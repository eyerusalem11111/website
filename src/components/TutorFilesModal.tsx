import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Eye, FileText, FolderOpen, Loader2, X } from 'lucide-react';
import type { SupportedLanguage, TutorProfile, TutorRegistration21 } from '../types';
import { getRegisteredTutorsTableTranslations } from '../data/registeredTutorsTableTranslations';
import { getLocalizedDate, getRtlLayoutAttrs } from '../data/dashboardLocalization';
import {
  downloadDocumentOrImageFile,
  resolveVaultDataUrlAsync,
} from '../utils/documentVaultDb';
import { syncManager } from '../utils/syncManager';
import { collectAllTutorFiles, type CollectedTutorFile } from '../utils/tutorCvAndFiles';

export interface TutorFilesModalProps {
  tutor: TutorProfile;
  regRecord?: TutorRegistration21 | null;
  language: SupportedLanguage;
  onClose: () => void;
  onPreviewDocument: (docInfo: {
    tutorId: string;
    tutorEmail?: string;
    tutorName: string;
    title: string;
    docType: string;
    docField: string;
    fileName: string;
    mimeType?: string;
    fileSize?: number;
    url: string;
  }) => void;
  onNotify?: (
    type: 'success' | 'error' | 'info' | 'warning',
    message: string,
    title?: string
  ) => void;
}

export const TutorFilesModal: React.FC<TutorFilesModalProps> = React.memo(
  ({ tutor, regRecord, language, onClose, onPreviewDocument, onNotify }) => {
    const tr = useMemo(() => getRegisteredTutorsTableTranslations(language), [language]);
    const langKey = language || 'en';
    const files = useMemo(() => collectAllTutorFiles(tutor, regRecord), [tutor, regRecord]);
    const [busyId, setBusyId] = useState<string | null>(null);

    const resolveFileUrl = async (file: CollectedTutorFile): Promise<string> => {
      if (file.url && !file.url.startsWith('vault://') && !file.attachmentDeferred) {
        return file.url;
      }
      if (file.source === 'qualification_desk' && file.qualDocId) {
        const fetched = await syncManager.fetchQualificationAttachment(file.qualDocId);
        if (fetched) return fetched;
      }
      const vaultHit = await resolveVaultDataUrlAsync(
        file.url,
        tutor.id,
        file.field,
        tutor.email
      );
      if (vaultHit?.dataUrl && !vaultHit.dataUrl.startsWith('vault://')) {
        return vaultHit.dataUrl;
      }
      return file.url || '';
    };

    const handleView = async (file: CollectedTutorFile) => {
      setBusyId(file.id);
      try {
        const url = await resolveFileUrl(file);
        if (!url) {
          onNotify?.('error', tr.fileErrorNotice, file.label);
          return;
        }
        onPreviewDocument({
          tutorId: tutor.id,
          tutorEmail: tutor.email,
          tutorName: tutor.name,
          title: `${tutor.name} — ${file.label}`,
          docType: file.label,
          docField: file.field,
          fileName: file.fileName,
          mimeType: file.mimeType,
          fileSize: file.size,
          url,
        });
      } catch {
        onNotify?.('error', tr.fileErrorNotice, file.label);
      } finally {
        setBusyId(null);
      }
    };

    const handleDownload = async (file: CollectedTutorFile) => {
      setBusyId(file.id);
      try {
        const url = await resolveFileUrl(file);
        const ok = await downloadDocumentOrImageFile({
          url,
          fileName: file.fileName,
          title: file.label,
          holderName: tutor.name,
          docType: file.label,
          ownerId: tutor.id,
          docField: file.field,
          ownerEmail: tutor.email,
        });
        if (!ok) {
          onNotify?.('error', tr.fileErrorNotice, file.label);
        } else {
          onNotify?.('success', `${file.fileName} downloaded.`, file.label);
        }
      } catch {
        onNotify?.('error', tr.fileErrorNotice, file.label);
      } finally {
        setBusyId(null);
      }
    };

    const modalNode = (
      <div
        {...getRtlLayoutAttrs(langKey)}
        className="fixed inset-0 z-[100050] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs"
        onClick={onClose}
      >
        <div
          className="bg-white rounded-2xl border-2 border-[#004AAD] w-full max-w-2xl p-5 sm:p-6 shadow-2xl text-[#004AAD] space-y-4 max-h-[88vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-2 border-b-2 border-[#004AAD]/20 pb-3">
            <div className="flex items-center gap-2 min-w-0">
              <FolderOpen className="w-5 h-5 shrink-0" />
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-black break-words">
                  {tr.uploadedFilesTitle} — <bdi>{tutor.name}</bdi>
                </h3>
                <p className="text-[11px] font-bold opacity-85">
                  <bdi>{tutor.id}</bdi> &bull; <bdi>{files.length}</bdi> {tr.uploadedFilesBtn}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={tr.closeModal}
              className="p-1.5 rounded-full text-[#004AAD] hover:bg-[#004AAD] hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {files.length === 0 ? (
            <div className="p-8 rounded-xl border-2 border-dashed border-[#004AAD]/40 text-center text-xs font-bold">
              {tr.noFilesUploaded}
            </div>
          ) : (
            <div className="space-y-2.5">
              {files.map((file) => (
                <div
                  key={file.id}
                  className="p-3.5 rounded-xl border-2 border-[#004AAD] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-black text-xs break-words">{file.label}</div>
                      <div className="text-[11px] font-medium truncate">
                        <bdi>{file.fileName}</bdi>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold opacity-80">
                        {file.uploadedAt && (
                          <span>
                            <bdi>{getLocalizedDate(file.uploadedAt, langKey)}</bdi>
                          </span>
                        )}
                        {file.status && (
                          <span className="px-2 py-0.5 rounded-full border border-[#004AAD]">
                            {file.status}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === file.id}
                      onClick={() => handleView(file)}
                      className="px-3 py-1.5 rounded-lg bg-[#004AAD] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      {busyId === file.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                      <span>{tr.viewBtn}</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === file.id}
                      onClick={() => handleDownload(file)}
                      className="px-3 py-1.5 rounded-lg bg-white text-[#004AAD] border-2 border-[#004AAD] text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{tr.downloadBtn}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end pt-3 border-t border-[#004AAD]/20">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#004AAD] text-white text-xs font-black cursor-pointer"
            >
              {tr.closeModal}
            </button>
          </div>
        </div>
      </div>
    );

    return typeof document !== 'undefined' && document.body
      ? createPortal(modalNode, document.body)
      : modalNode;
  }
);

TutorFilesModal.displayName = 'TutorFilesModal';
