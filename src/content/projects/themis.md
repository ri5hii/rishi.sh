---
name: "Themis"
repo: "Themis"
url: "https://github.com/ri5hii/Themis"
description: "RAG-based legal document analysis that turns dense contracts into plain-language risk notes"
tags: ["Python", "RAG", "Legal Tech", "Machine Learning"]
groups: [personal]
order: 9
links: []
intro: |
  Themis reads PDF, scanned, image and plain-text legal documents and returns clause-level risk annotations with plain-language explanations and a simplified summary.

  It is built to narrow the access-to-justice gap by making contracts easier to understand without a lawyer.
---

## Pipeline
- Parse: Docling extracts structured markdown with character spans and native OCR for scans
- Extract: regex triggers plus a LegalBERT prototype classifier over a 15-type lease clause taxonomy
- Retrieve: LegalBERT embeddings and FAISS over a curated statute corpus
- Risk: rule-based engine with hybrid confidence scoring
- Simplify: grammar-constrained Qwen2.5-1.5B-Instruct produces plain-language JSON output

## Inputs
- PDF, scanned images, plain text and image-only documents
- Lease and rental agreements in the current corpus
- Statutory context from the Model Tenancy Act 2021 and Delhi Rent Act 1958

## Goals
- Clause-level risk instead of a generic summary
- Explanations a non-lawyer can act on
- A foundation for affordable legal triage
