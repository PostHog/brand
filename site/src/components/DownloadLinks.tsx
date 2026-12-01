import posthog from "posthog-js"
import { useEffect, useRef, useState } from "react"
import {
  absoluteUrl,
  assetFileName,
  assetFilePath,
  type AssetRef,
  type ImageFormat,
} from "../agent-paths.ts"
import { assetProperties } from "../analytics.ts"
import { copyToClipboard } from "../clipboard.ts"

const FORMATS: readonly ImageFormat[] = ["svg", "png"]

/** Which file's link was just copied, and whether it landed; cleared after 1.4s. */
function useCopyLink(asset: AssetRef) {
  const [copied, setCopied] = useState<{ path: string; ok: boolean } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  // A different file (a preset switched to its on-white version) starts with nothing copied.
  useEffect(() => setCopied(null), [asset.type, asset.slug])

  const copyLink = (path: string, format: string) => {
    // Started straight from the click: Safari only allows a clipboard write inside the gesture.
    void copyToClipboard(absoluteUrl(path)).then((ok) => {
      posthog.capture("asset copied", {
        ...assetProperties(asset),
        format: `${format} url`,
        trigger: "copy link",
        success: ok,
      })
      setCopied({ path, ok })
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(null), 1400)
    })
  }
  const copyLabel = (path: string, idle: string) =>
    copied?.path === path ? (copied.ok ? "Copied!" : "Couldn't copy") : idle
  return { copyLink, copyLabel }
}

function onDownload(asset: AssetRef, format: string) {
  posthog.capture("asset downloaded", { ...assetProperties(asset), format, source: "link" })
}

const DOWNLOAD_ICON = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 4v11m-5-5 5 5 5-5M5 20h14" />
  </svg>
)
const LINK_ICON = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" />
  </svg>
)

/** One file in a {@link FileRows} list. */
export interface FileRow {
  /** The chip at the start of the row, e.g. "SVG". */
  label: string
  /** What the file is, after the chip, when the chip alone doesn't say. */
  name?: string
  /** Site path of the file, e.g. `/logo/posthog-favicon.svg`. */
  path: string
  /** Name a download is saved as, with its extension. */
  fileName: string
  /** The `format` its analytics events carry, e.g. "svg". */
  format: string
}

/**
 * Small rows of files (for cards): each one's chip, a Download link, and a Copy link button
 * that copies its stable URL. `asset` is what the analytics events are about.
 */
export function FileRows({ asset, files }: { asset: AssetRef; files: readonly FileRow[] }) {
  const { copyLink, copyLabel } = useCopyLink(asset)
  return (
    <div className="file-links">
      {files.map(({ label, name, path, fileName, format }) => {
        const url = absoluteUrl(path)
        return (
          <div key={path} className="file-row">
            <span className="file-format">{label}</span>
            {name ? <span className="file-name">{name}</span> : null}
            <a
              className="file-action"
              href={path}
              download={fileName}
              title={`Download ${url}`}
              onClick={() => onDownload(asset, format)}
            >
              {DOWNLOAD_ICON}
              Download
            </a>
            <button
              type="button"
              className="file-action"
              title={`Copy ${url}`}
              onClick={() => copyLink(path, format)}
              aria-live="polite"
            >
              {LINK_ICON}
              {copyLabel(path, "Copy link")}
            </button>
          </div>
        )
      })}
    </div>
  )
}

/**
 * Plain links to an asset's static SVG and PNG — the same stable URLs the markdown, llms.txt
 * and catalog.json hand to agents — to download each file or copy its URL, so a person can
 * paste it into a doc, a prompt or a vendor's form.
 *
 * `compact` lays them out as {@link FileRows} (for cards); the default is a pair of download
 * buttons with a "Copy link" line under them.
 */
export function DownloadLinks({ asset, compact }: { asset: AssetRef; compact?: boolean }) {
  const { copyLink, copyLabel } = useCopyLink(asset)

  if (compact) {
    return (
      <FileRows
        asset={asset}
        files={FORMATS.map((format) => ({
          label: format.toUpperCase(),
          path: assetFilePath(asset, format),
          fileName: `${assetFileName(asset)}.${format}`,
          format,
        }))}
      />
    )
  }

  return (
    <span className="download-links">
      {FORMATS.map((format) => {
        const path = assetFilePath(asset, format)
        return (
          <a
            key={format}
            className="btn"
            href={path}
            download={`${assetFileName(asset)}.${format}`}
            title={absoluteUrl(path)}
            onClick={() => onDownload(asset, format)}
          >
            Download {format.toUpperCase()}
          </a>
        )
      })}
      <span className="copy-links">
        Copy link:
        {FORMATS.map((format) => (
          <button
            key={format}
            type="button"
            className="link-button"
            title={absoluteUrl(assetFilePath(asset, format))}
            onClick={() => copyLink(assetFilePath(asset, format), format)}
            aria-live="polite"
          >
            {copyLabel(assetFilePath(asset, format), format.toUpperCase())}
          </button>
        ))}
      </span>
    </span>
  )
}
