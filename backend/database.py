"""User-scoped Supabase PostgREST access; database RLS remains mandatory."""
import json
import re
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, build_opener
from urllib.error import HTTPError, URLError

if __package__:
    from .config import get_settings
    from .security import NoRedirect
else:
    from config import get_settings
    from security import NoRedirect


class DatabaseError(RuntimeError):
    """Sanitized database failure; never expose upstream secrets or bodies."""


def select_rows(table: str, access_token: str, *, columns: tuple[str, ...] = ('*',),
                equals: dict[str, str] | None = None, limit: int = 100) -> list[dict]:
    """Read rows using the caller's access token, never a service-role key.

    Call only from authenticated routes with server-selected table/column names.
    Enable and test RLS policies on every exposed table before deployment.
    """
    identifier = r'[A-Za-z_][A-Za-z0-9_]*'
    if not re.fullmatch(identifier, table) or not columns or any(
        c != '*' and not re.fullmatch(identifier, c) for c in columns
    ):
        raise ValueError('Invalid database identifier')
    if not isinstance(limit, int) or not 1 <= limit <= 500:
        raise ValueError('Invalid row limit')
    if not access_token or len(access_token) > 8192 or any(c.isspace() for c in access_token):
        raise DatabaseError('Valid user access token required')
    settings = get_settings()
    base = settings.supabase_url.rstrip('/')
    parsed = urlsplit(base)
    if (parsed.scheme != 'https' or not parsed.hostname or parsed.username
            or parsed.password or parsed.path or parsed.query or parsed.fragment
            or not settings.supabase_publishable_key):
        raise DatabaseError('Database service not configured')
    params = [('select', ','.join(columns)), ('limit', str(limit))]
    for key, value in (equals or {}).items():
        if not re.fullmatch(identifier, key) or key in {'select', 'limit', 'offset', 'order', 'and', 'or'}:
            raise ValueError('Invalid filter column')
        params.append((key, 'eq.' + str(value)))
    request = Request(base + '/rest/v1/' + table + '?' + urlencode(params), headers={
        'apikey': settings.supabase_publishable_key,
        'Authorization': 'Bearer ' + access_token,
        'Accept': 'application/json',
    })
    try:
        with build_opener(NoRedirect()).open(request, timeout=10) as response:
            raw = response.read(2_000_001)
        if len(raw) > 2_000_000:
            raise DatabaseError('Database response too large')
        rows = json.loads(raw)
        if not isinstance(rows, list) or any(not isinstance(row, dict) for row in rows):
            raise DatabaseError('Unexpected database response')
        return rows
    except HTTPError as exc:
        if exc.code in (401, 403):
            raise DatabaseError('Database access denied') from None
        raise DatabaseError('Database request failed') from None
    except (URLError, OSError, ValueError) as exc:
        raise DatabaseError('Database service unavailable') from None
