"use client";

import { ArrowUpRight, Download, ExternalLink } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface ResumeDialogProps {
  url: string;
  labels: {
    view: string;
    download: string;
    openInNewTab: string;
    fallback: string;
  };
}

/**
 * "View Full Resume": opens the PDF in a viewer on top of the page, with the
 * download button right there. Phones cannot preview PDFs inside a frame, so
 * they get the two buttons instead of an empty viewer.
 */
export function ResumeDialog({ url, labels }: ResumeDialogProps) {
  const button =
    "inline-flex items-center gap-2 rounded-full border border-foreground/25 px-4 py-2 text-sm font-medium text-foreground transition duration-200 hover:bg-foreground/10 active:scale-[0.98]";

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="group inline-flex items-center gap-2 text-sm font-medium text-foreground transition-colors hover:text-brand"
        >
          {labels.view}
          <ArrowUpRight
            size={14}
            aria-hidden="true"
            className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </button>
      </DialogTrigger>

      <DialogContent className="h-[92dvh] max-w-5xl grid-rows-[auto_1fr] gap-0 overflow-hidden p-0 sm:rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3 pl-5 pr-14">
          <DialogTitle className="text-sm font-semibold text-foreground">{labels.view}</DialogTitle>
          <DialogDescription className="sr-only">{labels.fallback}</DialogDescription>
          <div className="flex flex-wrap items-center gap-2">
            <a href={url} download className={button}>
              <Download size={14} aria-hidden="true" />
              {labels.download}
            </a>
            <a href={url} target="_blank" rel="noopener noreferrer" className={`${button} hidden sm:inline-flex`}>
              <ExternalLink size={14} aria-hidden="true" />
              {labels.openInNewTab}
            </a>
          </div>
        </div>

        <iframe
          src={`${url}#view=FitH`}
          title={labels.view}
          className="hidden h-full w-full bg-muted sm:block"
        />
        <div className="flex flex-col items-center justify-center gap-4 p-8 text-center sm:hidden">
          <p className="max-w-xs text-sm text-muted-foreground">{labels.fallback}</p>
          <a href={url} target="_blank" rel="noopener noreferrer" className={button}>
            <ExternalLink size={14} aria-hidden="true" />
            {labels.openInNewTab}
          </a>
        </div>
      </DialogContent>
    </Dialog>
  );
}
