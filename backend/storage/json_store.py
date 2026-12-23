import json
import os
import shutil
import tempfile
import threading
from datetime import datetime
from config import Config

# Per-file reentrant thread locks to prevent concurrent conflicting writes
_FILE_LOCKS = {}
_LOCK_GUARD = threading.Lock()


def _get_lock(filename: str) -> threading.RLock:
    with _LOCK_GUARD:
        if filename not in _FILE_LOCKS:
            _FILE_LOCKS[filename] = threading.RLock()
        return _FILE_LOCKS[filename]


def _file_path(filename: str) -> str:
    os.makedirs(Config.DATA_DIR, exist_ok=True)
    return os.path.join(Config.DATA_DIR, filename)


def ensure_data_files() -> None:
    """Create any missing JSON data files with an empty JSON array."""
    for name in ("users.json", "transactions.json", "budgets.json", "goals.json"):
        path = _file_path(name)
        if not os.path.exists(path):
            write_collection(name, [])


def read_collection(filename: str) -> list:
    """
    Safely read a JSON list from backend/data/<filename>.
    Handles missing, empty, or corrupted JSON files gracefully.
    """
    lock = _get_lock(filename)
    path = _file_path(filename)

    with lock:
        if not os.path.exists(path):
            write_collection(filename, [])
            return []

        try:
            with open(path, "r", encoding="utf-8") as f:
                content = f.read().strip()
                if not content:
                    return []
                data = json.loads(content)
                return data if isinstance(data, list) else []
        except (json.JSONDecodeError, OSError):
            # Preserve the corrupted file as a backup and recover cleanly
            backup_name = f"{path}.corrupt.{datetime.utcnow().strftime('%Y%m%d%H%M%S')}.bak"
            try:
                if os.path.exists(path):
                    shutil.copy2(path, backup_name)
            except OSError:
                pass
            write_collection(filename, [])
            return []


def write_collection(filename: str, items: list) -> None:
    """
    Atomically write a Python list to backend/data/<filename>.
    Uses a temporary file + os.replace while holding the file lock.
    """
    lock = _get_lock(filename)
    path = _file_path(filename)
    os.makedirs(os.path.dirname(path), exist_ok=True)

    with lock:
        fd, tmp_path = tempfile.mkstemp(
            prefix=f".{filename}.",
            suffix=".tmp",
            dir=os.path.dirname(path),
        )
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as tmp_file:
                json.dump(items, tmp_file, indent=2, ensure_ascii=False)
                tmp_file.flush()
                os.fsync(tmp_file.fileno())
            os.replace(tmp_path, path)
        except Exception:
            if os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass
            raise


def find_one(filename: str, predicate) -> dict | None:
    items = read_collection(filename)
    for item in items:
        if predicate(item):
            return item
    return None


def insert_item(filename: str, item: dict) -> dict:
    lock = _get_lock(filename)
    with lock:
        items = read_collection(filename)
        items.append(item)
        write_collection(filename, items)
        return item


def update_item(filename: str, item_id: str, user_id: str, updates: dict) -> dict | None:
    lock = _get_lock(filename)
    with lock:
        items = read_collection(filename)
        updated = None
        for idx, item in enumerate(items):
            if item.get("id") == item_id and item.get("user_id") == user_id:
                items[idx] = {**item, **updates}
                updated = items[idx]
                break
        if updated is not None:
            write_collection(filename, items)
        return updated


def delete_item(filename: str, item_id: str, user_id: str) -> bool:
    lock = _get_lock(filename)
    with lock:
        items = read_collection(filename)
        filtered = [
            item
            for item in items
            if not (item.get("id") == item_id and item.get("user_id") == user_id)
        ]
        if len(filtered) == len(items):
            return False
        write_collection(filename, filtered)
        return True
