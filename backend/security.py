"""Verify Supabase access tokens through the project's Auth service."""
import json
from dataclasses import dataclass
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler
from uuid import UUID

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

if __package__:
    from .config import get_settings
else:
    from config import get_settings

bearer = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class AuthenticatedUser:
    id: UUID


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def unauthorized():
    return HTTPException(401, 'Valid access token required',
                         headers={'WWW-Authenticate': 'Bearer'})


def require_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)) -> AuthenticatedUser:
    """Use as a dependency on protected routes; never trust decoded claims alone."""
    if credentials is None or credentials.scheme.lower() != 'bearer':
        raise unauthorized()
    token = credentials.credentials
    if not token or len(token) > 8192 or any(c.isspace() for c in token):
        raise unauthorized()
    settings = get_settings()
    url = settings.supabase_url.rstrip('/')
    parsed = urlsplit(url)
    if (parsed.scheme != 'https' or not parsed.hostname or parsed.username
            or parsed.password or parsed.path or parsed.query or parsed.fragment
            or not settings.supabase_publishable_key):
        raise HTTPException(503, 'Authentication service not configured')
    request = Request(url + '/auth/v1/user', headers={
        'apikey': settings.supabase_publishable_key,
        'Authorization': 'Bearer ' + token,
        'Accept': 'application/json',
    })
    try:
        with build_opener(NoRedirect()).open(request, timeout=8) as response:
            data = json.loads(response.read(65537))
        if not isinstance(data, dict):
            raise ValueError('Invalid response')
        return AuthenticatedUser(id=UUID(data['id']))
    except HTTPError as exc:
        if exc.code in (401, 403):
            raise unauthorized() from None
        raise HTTPException(503, 'Authentication service unavailable') from None
    except (URLError, OSError, ValueError, KeyError, TypeError, AttributeError):
        raise HTTPException(503, 'Authentication service unavailable') from None
