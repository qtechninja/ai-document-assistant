# MVP Plan: AI Document Assistant

## Description
A RAG-powered web app where users upload PDFs and query them through a streaming AI chat interface backed by pgvector semantic search.

## Tech Stack
- **frontend**: Next.js 14 + TypeScript + Tailwind CSS
- **backend**: Node.js + NestJS + LangChain
- **database**: PostgreSQL + pgvector
- **testing**: Playwright

## Features
1. PDF upload & processing — drag-and-drop upload, text extraction, chunking, and vector embedding via OpenAI + LangChain
2. RAG chat interface — ask questions against uploaded documents with streaming responses and inline source citations
3. Document library — list, preview metadata, and delete uploaded documents with per-document status (processing/ready)
4. Semantic search — standalone search bar returning ranked document passages with page references
5. Auth — JWT-based register/login protecting all document and chat routes

## Pages
- Login / Register
- Document Library
- Chat

## API Endpoints
- POST /api/auth/register
- POST /api/auth/login
- GET /api/documents
- POST /api/documents/upload
- DELETE /api/documents/:id
- POST /api/chat
- GET /api/chat/history/:documentId
- POST /api/search

## Data Models
### User
Fields: id, email, passwordHash, createdAt

### Document
Fields: id, userId, filename, fileSize, status, pageCount, createdAt

### DocumentChunk
Fields: id, documentId, content, embedding, pageNumber, chunkIndex

### Message
Fields: id, userId, documentId, role, content, sources, createdAt
