import httpx
from typing import Any, Optional, Union, List
from app.core.config import settings


class SupabaseClient:
    """Direct REST API client for Supabase (avoids SDK compatibility issues)"""

    def __init__(self, url: str, key: str):
        self.url = url.rstrip('/')
        self.key = key
        self.rest_url = f"{self.url}/rest/v1"
        self.headers = {
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            "Prefer": "return=representation"
        }

    def table(self, table_name: str) -> "TableQuery":
        return TableQuery(self, table_name)


class TableQuery:
    """Query builder for Supabase tables"""

    def __init__(self, client: SupabaseClient, table_name: str):
        self.client = client
        self.table_name = table_name
        self.url = f"{client.rest_url}/{table_name}"
        self._filters: List[str] = []
        self._select_columns: str = "*"
        self._order_by: Optional[str] = None
        self._limit_val: Optional[int] = None
        self._single: bool = False

    def select(self, columns: str = "*") -> "TableQuery":
        self._select_columns = columns
        return self

    def eq(self, column: str, value: Any) -> "TableQuery":
        self._filters.append(f"{column}=eq.{value}")
        return self

    def neq(self, column: str, value: Any) -> "TableQuery":
        self._filters.append(f"{column}=neq.{value}")
        return self

    def gt(self, column: str, value: Any) -> "TableQuery":
        self._filters.append(f"{column}=gt.{value}")
        return self

    def gte(self, column: str, value: Any) -> "TableQuery":
        self._filters.append(f"{column}=gte.{value}")
        return self

    def lt(self, column: str, value: Any) -> "TableQuery":
        self._filters.append(f"{column}=lt.{value}")
        return self

    def lte(self, column: str, value: Any) -> "TableQuery":
        self._filters.append(f"{column}=lte.{value}")
        return self

    def like(self, column: str, pattern: str) -> "TableQuery":
        self._filters.append(f"{column}=like.{pattern}")
        return self

    def ilike(self, column: str, pattern: str) -> "TableQuery":
        self._filters.append(f"{column}=ilike.{pattern}")
        return self

    def is_(self, column: str, value: Any) -> "TableQuery":
        self._filters.append(f"{column}=is.{value}")
        return self

    def in_(self, column: str, values: list) -> "TableQuery":
        values_str = ",".join(str(v) for v in values)
        self._filters.append(f"{column}=in.({values_str})")
        return self

    def order(self, column: str, desc: bool = False) -> "TableQuery":
        direction = "desc" if desc else "asc"
        self._order_by = f"{column}.{direction}"
        return self

    def limit(self, count: int) -> "TableQuery":
        self._limit_val = count
        return self

    def single(self) -> "TableQuery":
        self._single = True
        return self

    def _build_url(self) -> str:
        params = [f"select={self._select_columns}"]
        params.extend(self._filters)
        if self._order_by:
            params.append(f"order={self._order_by}")
        if self._limit_val:
            params.append(f"limit={self._limit_val}")
        return f"{self.url}?{'&'.join(params)}"

    def execute(self) -> "QueryResult":
        url = self._build_url()
        headers = self.client.headers.copy()
        if self._single:
            headers["Accept"] = "application/vnd.pgrst.object+json"

        with httpx.Client() as client:
            response = client.get(url, headers=headers)
            return QueryResult(response, self._single)

    def insert(self, data: Union[dict, list]) -> "QueryResult":
        with httpx.Client() as client:
            response = client.post(
                self.url,
                headers=self.client.headers,
                json=data
            )
            return QueryResult(response, False)

    def update(self, data: dict) -> "QueryResult":
        url = self._build_url()
        with httpx.Client() as client:
            response = client.patch(
                url,
                headers=self.client.headers,
                json=data
            )
            return QueryResult(response, False)

    def delete(self) -> "QueryResult":
        url = self._build_url()
        with httpx.Client() as client:
            response = client.delete(url, headers=self.client.headers)
            return QueryResult(response, False)


class QueryResult:
    """Result wrapper for Supabase queries"""

    def __init__(self, response: httpx.Response, single: bool):
        self.response = response
        self._single = single
        self._data = None
        self._error = None

        if response.status_code >= 400:
            try:
                error_data = response.json()
                self._error = error_data.get("message", str(error_data))
            except Exception:
                self._error = response.text
        else:
            try:
                self._data = response.json()
            except Exception:
                self._data = None

    @property
    def data(self) -> Any:
        return self._data

    @property
    def error(self) -> Optional[str]:
        return self._error

    def __bool__(self) -> bool:
        return self._error is None


# Global client instances
_supabase_client: Optional[SupabaseClient] = None


def get_supabase() -> SupabaseClient:
    global _supabase_client
    if _supabase_client is None:
        _supabase_client = SupabaseClient(
            settings.SUPABASE_URL,
            settings.SUPABASE_KEY
        )
    return _supabase_client


def get_supabase_admin() -> SupabaseClient:
    """Get Supabase client with service role key for admin operations"""
    if settings.SUPABASE_SERVICE_KEY:
        return SupabaseClient(
            settings.SUPABASE_URL,
            settings.SUPABASE_SERVICE_KEY
        )
    return get_supabase()
