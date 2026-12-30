# Research methodology

Research title: An Explainable Multimodal AI Framework for Heterogeneous Medical Report Understanding Using OCR and Retrieval-Augmented Generation.

Evaluate five configurations:
E1 OCR only; E2 OCR + rule validation; E3 OCR + LLM; E4 OCR + LLM + RAG; E5 confidence-aware extraction + medical validation + RAG + evidence verification.

Metrics:
- OCR: CER, WER.
- Extraction: precision, recall, F1.
- Classification: accuracy, macro-F1.
- Abnormality detection against report-provided ranges: sensitivity, specificity, F1.
- Explanation: factual correctness, evidence support, unsupported-claim rate.
- System: processing time, retrieval latency, failure rate.

Use patient-independent splits where possible, annotated ground truth, documented inclusion/exclusion criteria, dataset licensing and reproducible configuration. Store raw predictions and experiment metadata. Do not report scores until measured on a defined held-out set. This repository contains no fabricated results.
