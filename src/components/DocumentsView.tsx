"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  getDocuments,
  uploadDocument,
  deleteDocument,
  getUploadStatus,
} from "@/lib/api";

interface Document {
  id: string;
  filename: string;
  status: string;
  page_count: number | null;
  chunk_count: number | null;
  file_size_bytes: number | null;
  created_at: string;
}

export default function DocumentsView() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadDocuments();
  }, []);

  // Poll for processing documents
  useEffect(() => {
    const processing = documents.filter(
      (d) => d.status === "uploading" || d.status === "processing"
    );

    if (processing.length === 0) return;

    const interval = setInterval(async () => {
      for (const doc of processing) {
        try {
          const status = await getUploadStatus(doc.id);
          if (status.status !== doc.status) {
            loadDocuments();
          }
        } catch {
          // ignore
        }
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [documents]);

  const loadDocuments = async () => {
    try {
      const data = await getDocuments();
      setDocuments(data);
    } catch {
      // failed to load
    }
  };

  const handleUpload = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        if (!file.name.toLowerCase().endsWith(".pdf")) {
          alert(`${file.name} is not a PDF file`);
          continue;
        }
        await uploadDocument(file);
      }
      await loadDocuments();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }, []);

  const handleDelete = async (docId: string, filename: string) => {
    if (!confirm(`Delete "${filename}"?`)) return;

    try {
      await deleteDocument(docId);
      await loadDocuments();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const formatSize = (bytes: number | null) => {
    if (!bytes) return "-";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = {
      uploading: "bg-yellow-900 text-yellow-300",
      processing: "bg-blue-900 text-blue-300",
      ready: "bg-green-900 text-green-300",
      failed: "bg-red-900 text-red-300",
    };
    return (
      <span
        className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status] || "bg-gray-800 text-gray-400"}`}
      >
        {status}
      </span>
    );
  };

  return (
    <div className="flex flex-col h-full p-6">
      <h2 className="text-xl font-bold text-white mb-6">Documents</h2>

      {/* Upload Area */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleUpload(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition mb-6 ${
          dragOver
            ? "border-blue-500 bg-blue-500/10"
            : "border-gray-700 hover:border-gray-600"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          multiple
          className="hidden"
          onChange={(e) => handleUpload(e.target.files)}
        />
        {uploading ? (
          <p className="text-blue-400">Uploading...</p>
        ) : (
          <>
            <p className="text-gray-400 mb-1">
              Drag & drop PDF files here, or click to browse
            </p>
            <p className="text-gray-600 text-sm">Max 50MB per file</p>
          </>
        )}
      </div>

      {/* Document List */}
      <div className="flex-1 overflow-y-auto space-y-3">
        {documents.map((doc) => (
          <div
            key={doc.id}
            className="flex items-center justify-between p-4 bg-gray-800 rounded-xl"
          >
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">
                {doc.filename}
              </p>
              <p className="text-gray-500 text-xs mt-1">
                {formatSize(doc.file_size_bytes)}
                {doc.page_count && ` · ${doc.page_count} pages`}
                {doc.chunk_count && ` · ${doc.chunk_count} chunks`}
              </p>
            </div>
            <div className="flex items-center gap-3 ml-4">
              {statusBadge(doc.status)}
              <button
                onClick={() => handleDelete(doc.id, doc.filename)}
                className="text-gray-500 hover:text-red-400 transition text-sm"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
        {documents.length === 0 && (
          <p className="text-gray-600 text-center mt-8">
            No documents uploaded yet
          </p>
        )}
      </div>
    </div>
  );
}
