package com.example.demo.service;

import java.io.ByteArrayInputStream;
import java.util.Locale;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.xwpf.extractor.XWPFWordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * Extracts plain text from uploaded PDF and DOCX resumes without requiring an external Python service.
 */
@Service
public class ResumeParserService {

    private static final int MAX_EXTRACTED_CHARS = 12_000;
    private static final long MAX_FILE_BYTES = 5L * 1024L * 1024L;

    public void validateResumeFile(String originalFilename, byte[] bytes) {
        if (bytes == null || bytes.length == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Resume file is empty.");
        }
        if (bytes.length > MAX_FILE_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File size exceeds 5MB limit.");
        }
        String lower = (originalFilename == null ? "" : originalFilename).toLowerCase(Locale.ROOT);
        if (!lower.endsWith(".pdf") && !lower.endsWith(".docx")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported format. Please upload a PDF or DOCX file.");
        }
    }

    public String extractText(String originalFilename, byte[] bytes) {
        String lower = (originalFilename == null ? "" : originalFilename).toLowerCase(Locale.ROOT);
        try {
            String raw;
            if (lower.endsWith(".pdf")) {
                raw = extractPdf(bytes);
            } else if (lower.endsWith(".docx")) {
                raw = extractDocx(bytes);
            } else {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported format. Please upload a PDF or DOCX file.");
            }
            return normalize(raw);
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            return "";
        }
    }

    private String extractPdf(byte[] bytes) throws Exception {
        try (PDDocument doc = Loader.loadPDF(bytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            return stripper.getText(doc);
        }
    }

    private String extractDocx(byte[] bytes) throws Exception {
        try (XWPFDocument doc = new XWPFDocument(new ByteArrayInputStream(bytes));
             XWPFWordExtractor extractor = new XWPFWordExtractor(doc)) {
            return extractor.getText();
        }
    }

    private String normalize(String text) {
        if (text == null) return "";
        String cleaned = text
                .replace('\u00A0', ' ')
                .replaceAll("[ \\t]+", " ")
                .replaceAll("\\r?\\n{3,}", "\n\n")
                .trim();
        if (cleaned.length() > MAX_EXTRACTED_CHARS) {
            return cleaned.substring(0, MAX_EXTRACTED_CHARS);
        }
        return cleaned;
    }
}
