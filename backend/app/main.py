import os
from typing import Any

import httpx
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="INTELLIREADS API",
    description="Intelligent Book Discovery & Recommendation Platform",
    version="1.0.0",
)

cors_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

OPEN_LIBRARY_URL = "https://openlibrary.org/search.json"

SEARCH_FIELDS = ",".join([
    "key", "title", "author_name", "publisher", "publish_year",
    "first_publish_year", "number_of_pages_median", "subject",
    "language", "cover_i", "isbn", "first_sentence"
])


def normalize_book(item: dict[str, Any]) -> dict[str, Any]:
    cover_id = item.get("cover_i")
    title = item.get("title") or "Untitled"
    authors = item.get("author_name") or []
    publishers = item.get("publisher") or []
    years = item.get("publish_year") or []
    subjects = item.get("subject") or []
    languages = item.get("language") or []
    isbns = item.get("isbn") or []
    sentences = item.get("first_sentence") or []

    if isinstance(sentences, str):
        description = sentences
    else:
        description = sentences[0] if sentences else None

    work_key = item.get("key") or ""
    book_url = f"https://openlibrary.org{work_key}" if work_key else None

    return {
        "id": work_key or (isbns[0] if isbns else title),
        "title": title,
        "subtitle": None,
        "authors": authors,
        "publisher": publishers[0] if publishers else None,
        "publishedDate": str(max(years)) if years else (
            str(item["first_publish_year"])
            if item.get("first_publish_year") else None
        ),
        "description": description,
        "pageCount": item.get("number_of_pages_median"),
        "categories": subjects[:8],
        "averageRating": None,
        "ratingsCount": None,
        "language": languages[0] if languages else None,
        "thumbnail": (
            f"https://covers.openlibrary.org/b/id/{cover_id}-M.jpg"
            if cover_id else None
        ),
        "previewLink": book_url,
        "infoLink": book_url,
        "isbn": isbns[0] if isbns else None,
        "source": "Open Library",
    }


@app.get("/api/health")
async def health():
    return {
        "status": "online",
        "application": "INTELLIREADS",
        "version": "1.0.0",
        "provider": "Open Library",
    }


@app.get("/api/books/search")
async def search_books(
    q: str = Query(..., min_length=2, max_length=150),
    page: int = Query(0, ge=0, le=100),
    limit: int = Query(20, ge=1, le=40),
    order_by: str = Query("relevance", pattern="^(relevance|newest)$"),
):
    params = {
        "q": q.strip(),
        "page": page + 1,
        "limit": limit,
        "fields": SEARCH_FIELDS,
    }

    if order_by == "newest":
        params["sort"] = "new"

    try:
        async with httpx.AsyncClient(
            timeout=20.0,
            headers={"User-Agent": "IntelliReads/1.0 (book discovery application)"}
        ) as client:
            response = await client.get(OPEN_LIBRARY_URL, params=params)
            response.raise_for_status()
            data = response.json()

        books = [
            normalize_book(item)
            for item in data.get("docs", [])
        ]

        # Both keys are provided for frontend compatibility.
        return {
            "query": q,
            "totalItems": data.get("numFound", 0),
            "page": page,
            "limit": limit,
            "books": books,
            "items": books,
            "source": "Open Library",
        }

    except httpx.TimeoutException as exc:
        raise HTTPException(
            status_code=504,
            detail="Open Library request timed out. Please try again."
        ) from exc

    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Open Library returned HTTP {exc.response.status_code}."
        ) from exc

    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=502,
            detail="Unable to connect to Open Library. Check your internet connection."
        ) from exc

    except ValueError as exc:
        raise HTTPException(
            status_code=502,
            detail="Open Library returned an invalid response."
        ) from exc
