"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { getDownloadURL, listAll, ref, uploadBytes } from "firebase/storage";
import AdminShell from "@/components/admin/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { storage } from "@/lib/firebase";

type MediaImage = {
  name: string;
  url: string;
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function getStorageError(error: unknown) {
  if (typeof error === "object" && error !== null && "code" in error) {
    if (error.code === "storage/unauthorized") {
      return "Storage denied this action. Confirm your admin access and deploy the storage rules.";
    }
    if (error.code === "storage/bucket-not-found") {
      return "Firebase Storage is not enabled for this project.";
    }
  }
  return error instanceof Error ? error.message : "The image request failed.";
}

export default function Page() {
  const { user } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<MediaImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [copiedName, setCopiedName] = useState("");

  useEffect(() => {
    if (!user) return;
    let active = true;
    const folder = ref(storage, `admin-media/${user.uid}`);
    listAll(folder)
      .then(({ items }) =>
        Promise.all(
          items.map(async (item) => ({
            name: item.name,
            url: await getDownloadURL(item),
          }))
        )
      )
      .then((files) => {
        if (active) setImages(files.reverse());
      })
      .catch((cause: unknown) => {
        if (active) setError(getStorageError(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  async function uploadImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setError("Choose a JPEG, PNG, WebP, or GIF image.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setError("Images must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }
    if (!user) {
      setError("Sign in with an administrator account before uploading.");
      event.target.value = "";
      return;
    }

    setUploading(true);
    try {
      const safeName = file.name.replace(/[^A-Za-z0-9._-]/g, "_").slice(-100);
      const imageRef = ref(
        storage,
        `admin-media/${user.uid}/${crypto.randomUUID()}-${safeName || "image"}`
      );
      const uploaded = await uploadBytes(imageRef, file, {
        contentType: file.type,
      });
      const image = {
        name: uploaded.ref.name,
        url: await getDownloadURL(uploaded.ref),
      };
      setImages((current) => [image, ...current]);
    } catch (cause) {
      setError(getStorageError(cause));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function copyImageUrl(image: MediaImage) {
    setError("");
    try {
      await navigator.clipboard.writeText(image.url);
      setCopiedName(image.name);
      window.setTimeout(() => setCopiedName(""), 1800);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? `Could not copy image URL: ${cause.message}`
          : "Could not copy image URL."
      );
    }
  }

  return (
    <AdminShell title="Media" subtitle="Upload and copy image links for your site content.">
      <div className="space-y-5">
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <label htmlFor="admin-image-upload" className="block text-sm font-medium">
            Add an image
          </label>
          <p className="mt-1 text-sm text-[var(--muted)]">
            JPEG, PNG, WebP, or GIF; maximum 5 MB per image.
          </p>
          <input
            ref={inputRef}
            id="admin-image-upload"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            disabled={uploading}
            onChange={uploadImage}
            className="mt-4 block w-full max-w-xl rounded-lg border border-[var(--border)] bg-[var(--surface-secondary)] p-3 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-[var(--accent)] file:px-4 file:py-2 file:font-semibold file:text-white disabled:opacity-60"
          />
          {uploading && (
            <p className="mt-3 text-sm text-[var(--muted)]" role="status">
              Uploading image...
            </p>
          )}
        </section>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
          >
            {error}
          </p>
        )}

        <section aria-label="Uploaded images" className="space-y-3">
          {loading ? (
            <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
              Loading images...
            </p>
          ) : images.length === 0 ? (
            <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
              No images uploaded yet.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {images.map((image) => (
                <article
                  key={image.name}
                  className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
                >
                  <div className="relative aspect-[4/3] bg-[var(--surface-secondary)]">
                    <Image
                      src={image.url}
                      alt={image.name}
                      fill
                      unoptimized
                      className="object-contain"
                      sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                    />
                  </div>
                  <div className="space-y-3 p-4">
                    <p className="truncate text-sm font-medium" title={image.name}>
                      {image.name}
                    </p>
                    <button
                      type="button"
                      onClick={() => void copyImageUrl(image)}
                      className="w-full rounded-lg border border-[var(--border)] px-3 py-2.5 text-sm font-medium hover:bg-[var(--surface-secondary)]"
                    >
                      {copiedName === image.name ? "URL copied" : "Copy image URL"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
