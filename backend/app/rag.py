"""RAG adapter contract. Add licensed, versioned source ingestion before enabling clinical answers."""
from dataclasses import dataclass

@dataclass
class Evidence:
    title: str
    url: str
    publication_date: str | None
    excerpt: str

class KnowledgeRetriever:
    def retrieve(self, query: str, limit: int = 5) -> list[Evidence]:
        # Intentionally returns no evidence until trusted sources have been ingested.
        return []
