"use client";

import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, PhoneCall, UploadCloud, X } from "lucide-react";
import ReusableModal from "@/components/ui/CustomUi/ReuseableModal";
import ReusableGradientButton from "@/components/ui/CustomUi/ReusableGradientButton";
import { errorMessage } from "@/lib/apiRequest";
import { siteConfig } from "@/lib/site-config";
import type { IEquipmentItem, IPoolSummary } from "@/service/MyPoolService/MyPoolServiceApi";
import { UPLOAD_MAX_FILES, uploadFiles, validateImages } from "@/service/UploadService/UploadServiceApi";
import {
  WARRANTY_DESCRIPTION_MAX,
  WARRANTY_MAX_PHOTOS,
  createWarrantyClaim,
  type IWarrantyClaim,
} from "@/service/WarrantyService/WarrantyServiceApi";

const OTHER = "__other__";

interface Preview {
  file: File;
  url: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pools: IPoolSummary[];
  /** Machines of each pool, by pool id. */
  equipmentByPool: Record<string, IEquipmentItem[]>;
  /** Pre-selected pool / machine. `equipmentId` undefined = the customer chooses. */
  defaultPoolId?: string;
  defaultEquipmentId?: string;
  onCreated: (claim: IWarrantyClaim) => void;
}

const machineLabel = (m: IEquipmentItem) => [m.type, [m.brand, m.model].filter(Boolean).join(" ")].filter(Boolean).join(" · ");

const inputClass =
  "w-full h-11 px-3 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20";

interface FormProps extends Omit<Props, "open" | "onOpenChange"> {
  onClose: () => void;
  onBusyChange: (busy: boolean) => void;
}

/** Mounted only while the window is open, so every opening starts with a fresh form. */
const ClaimForm: React.FC<FormProps> = ({ pools, equipmentByPool, defaultPoolId, defaultEquipmentId, onCreated, onClose, onBusyChange }) => {
  const startPool = defaultPoolId || pools[0]?._id || "";
  const startMachines = equipmentByPool[startPool] || [];
  const [poolId, setPoolId] = useState(startPool);
  const [machineChoice, setMachineChoice] = useState(
    defaultEquipmentId && startMachines.some((m) => m._id === defaultEquipmentId) ? defaultEquipmentId : startMachines.length ? "" : OTHER,
  );
  const [machine, setMachine] = useState("");
  const [model, setModel] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<Preview[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [stage, setStage] = useState<"idle" | "uploading" | "sending">("idle");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<IWarrantyClaim | null>(null);
  const photosRef = useRef<Preview[]>([]);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  const machines = equipmentByPool[poolId] || [];
  const isOther = machineChoice === OTHER;

  const changePool = (id: string) => {
    setPoolId(id);
    setMachineChoice((equipmentByPool[id] || []).length ? "" : OTHER);
  };

  const addPhotos = (list: FileList | null) => {
    if (!list) return;
    const incoming = Array.from(list);
    const combined = [...photos.map((p) => p.file), ...incoming];
    if (combined.length > WARRANTY_MAX_PHOTOS) {
      setError(`You can add up to ${WARRANTY_MAX_PHOTOS} photos.`);
      return;
    }
    const invalid = validateImages(incoming);
    if (invalid) {
      setError(invalid);
      return;
    }
    setError(null);
    setPhotos((cur) => [...cur, ...incoming.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
  };

  const removePhoto = (index: number) =>
    setPhotos((cur) => {
      URL.revokeObjectURL(cur[index].url);
      return cur.filter((_, i) => i !== index);
    });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!poolId) return setError("Choose your pool.");
    if (!machineChoice) return setError("Choose the machine, or pick “Another machine”.");
    if (isOther && !machine.trim()) return setError("Tell us which machine it is.");
    if (!description.trim()) return setError("Tell us what is wrong.");

    setSubmitting(true);
    onBusyChange(true);
    setError(null);

    // The backend takes up to 4 files per upload: send the photos in batches.
    const urls: string[] = [];
    if (photos.length > 0) {
      setStage("uploading");
      for (let i = 0; i < photos.length; i += UPLOAD_MAX_FILES) {
        const res = await uploadFiles(
          photos.slice(i, i + UPLOAD_MAX_FILES).map((p) => p.file),
          poolId,
        );
        if (!res.success) {
          setSubmitting(false);
          onBusyChange(false);
          setStage("idle");
          setError(errorMessage(res, "We couldn't upload your photos. Please try again."));
          return;
        }
        urls.push(...res.data.map((f) => f.url));
      }
    }

    setStage("sending");
    const res = await createWarrantyClaim({
      poolId,
      ...(isOther
        ? {
            machine: machine.trim(),
            ...(model.trim() ? { model: model.trim() } : {}),
            ...(serialNumber.trim() ? { serialNumber: serialNumber.trim() } : {}),
          }
        : { equipmentId: machineChoice }),
      description: description.trim(),
      ...(urls.length ? { photos: urls } : {}),
    });
    setSubmitting(false);
    onBusyChange(false);
    setStage("idle");
    if (!res.success) {
      setError(errorMessage(res, "We couldn't send your claim. Please try again."));
      return;
    }
    setDone(res.data);
    onCreated(res.data);
  };

  return (
    <>
      {done ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <CheckCircle2 className="size-12 text-emerald-600" />
          <h3 className="text-lg font-bold text-gray-900">We&apos;ve received your claim</h3>
          <p className="text-sm text-gray-600 max-w-sm">
            Your claim number is <span className="font-semibold">{done.number}</span>. We&apos;ll let you know here as soon as we have news.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-2 px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold cursor-pointer"
          >
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5 text-gray-900 pb-2">
          {pools.length > 1 && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="wc-pool" className="text-sm font-bold">Pool</label>
              <select id="wc-pool" value={poolId} onChange={(e) => changePool(e.target.value)} className={inputClass}>
                {pools.map((p) => (
                  <option key={p._id} value={p._id}>{p.name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="wc-machine" className="text-sm font-bold">Which machine?</label>
            <select id="wc-machine" value={machineChoice} onChange={(e) => setMachineChoice(e.target.value)} className={inputClass}>
              <option value="" disabled>Choose a machine</option>
              {machines.map((m) => (
                <option key={m._id} value={m._id}>{machineLabel(m)}</option>
              ))}
              <option value={OTHER}>Another machine (not in the list)</option>
            </select>
          </div>

          {isOther && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-gray-50 border border-gray-200">
              <div className="flex flex-col gap-1.5 sm:col-span-3">
                <label htmlFor="wc-name" className="text-sm font-bold">Machine</label>
                <input id="wc-name" value={machine} maxLength={120} onChange={(e) => setMachine(e.target.value)} placeholder="e.g. Salt chlorinator" className={inputClass} />
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label htmlFor="wc-model" className="text-sm font-bold">Model <span className="text-xs font-normal text-gray-400">(optional)</span></label>
                <input id="wc-model" value={model} maxLength={120} onChange={(e) => setModel(e.target.value)} className={inputClass} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="wc-serial" className="text-sm font-bold">Serial no. <span className="text-xs font-normal text-gray-400">(optional)</span></label>
                <input id="wc-serial" value={serialNumber} maxLength={120} onChange={(e) => setSerialNumber(e.target.value)} className={inputClass} />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="wc-desc" className="text-sm font-bold">What is wrong?</label>
            <textarea
              id="wc-desc"
              value={description}
              maxLength={WARRANTY_DESCRIPTION_MAX}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="e.g. The pump stopped working yesterday and shows a red light."
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 resize-y"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold">
              Photos <span className="text-xs font-normal text-gray-400">(optional, up to {WARRANTY_MAX_PHOTOS})</span>
            </label>
            {photos.length > 0 && (
              <div className="flex gap-2 flex-wrap">
                {photos.map((p, i) => (
                  <div key={p.url} className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt={p.file.name} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removePhoto(i)}
                      aria-label={`Remove ${p.file.name}`}
                      className="absolute top-0.5 right-0.5 bg-black/60 text-white rounded-full p-0.5 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {photos.length < WARRANTY_MAX_PHOTOS && (
              <label className="border-2 border-dashed border-gray-200 hover:border-sky-400 rounded-xl p-5 flex flex-col items-center justify-center gap-2 text-center bg-gray-50/50 hover:bg-sky-50/20 transition-all cursor-pointer">
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    addPhotos(e.target.files);
                    e.target.value = "";
                  }}
                />
                <UploadCloud className="w-7 h-7 text-sky-500" />
                <span className="text-sm font-medium text-gray-700">Add photos or click to browse</span>
                <span className="text-xs text-gray-400">JPG, PNG or WebP, up to 8MB each</span>
              </label>
            )}
          </div>

          <p className="flex items-center gap-2 text-xs text-gray-500">
            <PhoneCall className="size-3.5 shrink-0" />
            <span>
              Water leak or electrical danger? Call us right away on{" "}
              <a href={siteConfig.contact.phoneHref} className="font-semibold text-sky-600 hover:text-sky-700">{siteConfig.contact.phone}</a>.
            </span>
          </p>

          {error && <div role="alert" className="w-full py-3 px-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">{error}</div>}

          <ReusableGradientButton
            type="submit"
            disabled={submitting}
            className="w-full h-12 text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
            {stage === "uploading" ? "Uploading photos..." : stage === "sending" ? "Sending your claim..." : "Send claim"}
          </ReusableGradientButton>
        </form>
      )}
    </>
  );
};

export const WarrantyClaimModal: React.FC<Props> = ({ open, onOpenChange, ...rest }) => {
  const [busy, setBusy] = useState(false);
  return (
    <ReusableModal
      open={open}
      onOpenChange={(next) => {
        if (next || !busy) onOpenChange(next);
      }}
      title="Report a fault"
      description="Tell us what went wrong. Our team will check your warranty and get back to you."
      maxWidth="sm:max-w-2xl"
    >
      <ClaimForm {...rest} onClose={() => onOpenChange(false)} onBusyChange={setBusy} />
    </ReusableModal>
  );
};

export default WarrantyClaimModal;
