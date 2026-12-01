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

/**
 * Plain links to an asset's static SVG and PNG — the same stable URLs the markdown, llms.txt
 * and catalog.json hand to agents — as download buttons, and under them a "Copy link" for each,
 * so a person can paste the URL into a doc, a prompt or a vendor's form.
 */
export function DownloadLinks({ asset }: { asset: AssetRef }) {
  const [copied, setCopied] = useState<{ format: ImageFormat; ok: boolean } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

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
            onClick={() =>
              posthog.capture("asset downloaded", {
                ...assetProperties(asset),
                format,
                source: "link",
              })
            }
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
            {copied?.format === format
              ? copied.ok
                ? "Copied!"
                : "Couldn't copy"
              : format.toUpperCase()}
          </button>
        ))}
      </span>
    </span>
  )
}
