#!/usr/bin/env python3
"""Full-paginated Google Drive folder listing.

Why this exists: a naive files.list call returns at most 100 entries
(pageSize cap). The Boot Camp canonical-render audit on 2026-12-03 missed
renders because a capped listing was treated as complete. Never trust a
listing unless every page has been read.

Usage:
  GOOGLE_OAUTH_TOKEN=<token> python3 list_drive_folder.py FOLDER_ID [out.json]

Prints (or writes) one JSON array of {id, name, size, mimeType, modifiedTime,
parents} for every non-trashed file in the folder, and a final summary line
to stderr with the true total.
"""
import json
import sys
import urllib.parse
import urllib.request

API = "https://www.googleapis.com/drive/v3/files"
FIELDS = "nextPageToken,files(id,name,size,mimeType,modifiedTime,parents,trashed)"


def list_all(folder_id, token):
    files = []
    page_token = None
    pages = 0
    while True:
        q = {
            "q": f"'{folder_id}' in parents and trashed = false",
            "pageSize": 1000,
            "fields": FIELDS,
            "supportsAllDrives": "true",
            "includeItemsFromAllDrives": "true",
        }
        if page_token:
            q["pageToken"] = page_token
        req = urllib.request.Request(
            API + "?" + urllib.parse.urlencode(q),
            headers={"Authorization": f"Bearer {token}"},
        )
        with urllib.request.urlopen(req) as r:
            data = json.load(r)
        pages += 1
        files.extend(data.get("files", []))
        page_token = data.get("nextPageToken")
        if not page_token:
            break
        if pages > 200:  # sanity stop: 200k files
            raise RuntimeError("pagination runaway")
    return files


def main():
    token = __import__("os").environ.get("GOOGLE_OAUTH_TOKEN")
    if not token:
        sys.exit("set GOOGLE_OAUTH_TOKEN")
    folder_id = sys.argv[1]
    files = list_all(folder_id, token)
    out = json.dumps(files, indent=1)
    if len(sys.argv) > 2:
        with open(sys.argv[2], "w") as f:
            f.write(out + "\n")
    else:
        print(out)
    print(f"TOTAL {len(files)} files ({folder_id})", file=sys.stderr)


if __name__ == "__main__":
    main()
