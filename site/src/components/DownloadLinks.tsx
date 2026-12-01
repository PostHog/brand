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

/** Which format's link was just copied, and whether it landed; cleared after 1.4s. */
function useCopyLink(asset: AssetRef) {
  const [copied, setCopied] = useState<{ format: ImageFormat; ok: boolean } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  // A different file (a preset switched to its on-white version) starts with nothing copied.
  useEffect(() => setCopied(null), [asset.type, asset.slug])

  const copyLink = (format: ImageFormat) => {
    // Started straight from the click: Safari only allows a clipboard write inside the gesture.
    void copyToClipboard(absoluteUrl(assetFilePath(asset, format))).then((ok) => {
      posthog.capture("asset copied", {
        ...assetProperties(asset),
        format: `${format} url`,
        trigger: "copy link",
        success: ok,
      })
      setCopied({ format, ok })
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(null), 1400)
    })
  }
  const copyLabel = (format: ImageFormat, idle: string) =>
    copied?.format === format ? (copied.ok ? "Copied!" : "Couldn't copy") : idle
  return { copyLink, copyLabel }
}

function onDownload(asset: AssetRef, format: ImageFormat) {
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

/**
 * Plain links to an asset's static SVG and PNG — the same stable URLs the markdown, llms.txt
 * and catalog.json hand to agents — to download each file or copy its URL, so a person can
 * paste it into a doc, a prompt or a vendor's form.
 *
 * `compact` lays them out as one small row per format (for cards); the default is a pair of
 * download buttons with a "Copy link" line under them.
 */
export function DownloadLinks({ asset, compact }: { asset: AssetRef; compact?: boolean }) {
  const { copyLink, copyLabel } = useCopyLink(asset)

  if (compact) {
    return (
      <div className="file-links">
        {FORMATS.map((format) => {
          const path = assetFilePath(asset, format)
          const url = absoluteUrl(path)
          return (
            <div key={format} className="file-row">
              <span className="file-format">{format.toUpperCase()}</span>
              <a
                className="file-action"
                href={path}
                download={`${assetFileName(asset)}.${format}`}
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
                onClick={() => copyLink(format)}
                aria-live="polite"
              >
                {LINK_ICON}
                {copyLabel(format, "Copy link")}
              </button>
            </div>
          )
        })}
      </div>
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
            onClick={() => copyLink(format)}
            aria-live="polite"
          >
            {copyLabel(format, format.toUpperCase())}
          </button>
        ))}
      </span>
    </span>
  )
}
