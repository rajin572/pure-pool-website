"use client";

import React, { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import {
  ReuseableForm,
  FormBase,
  FormInput,
  FormTextarea,
} from "@/components/ui/CustomUi/ReuseForm/Form";
import OnboardingActionRow from "./OnboardingActionRow";
import AddressAutocomplete from "./AddressAutocomplete";
import { placesEnabled } from "@/lib/googlePlaces";
import { OnboardingLocationData } from "@/service/OnboardingService/OnboardingServiceApi";

interface Step1LocationProps {
  initialData: OnboardingLocationData;
  onNext: (data: OnboardingLocationData) => void;
  isSaving?: boolean;
}

export const Step1Location: React.FC<Step1LocationProps> = ({
  initialData,
  onNext,
  isSaving = false,
}) => {
  const form = useForm<OnboardingLocationData>({
    defaultValues: initialData,
  });

  // Coordinates of the picked suggestion (or the ones saved earlier), with the address they belong to.
  const [picked, setPicked] = useState<{ address: string; lat: number; lng: number } | null>(
    initialData.coordinates ? { address: initialData.poolAddress.trim(), ...initialData.coordinates } : null,
  );
  const address = useWatch({ control: form.control, name: "poolAddress" }) ?? "";
  // Coordinates only count while the address still is the one that was picked.
  const hasCoordinates = Boolean(picked && picked.address === address.trim());

  const onSubmit = (data: OnboardingLocationData) => {
    // The address is the one thing the backend needs to create the pool.
    if (!data.poolAddress.trim()) {
      form.setError("poolAddress", { type: "required", message: "Enter the pool address" });
      return;
    }
    onNext({
      ...data,
      coordinates: picked && picked.address === data.poolAddress.trim() ? { lat: picked.lat, lng: picked.lng } : undefined,
    });
  };

  return (
    <div className="w-full bg-white rounded-3xl p-6 sm:p-10 shadow-lg border border-gray-100 flex flex-col gap-8">
      {/* Step Header */}
      <div className="flex flex-col gap-1.5">
        <h2 className="text-zinc-900 text-2xl sm:text-3xl font-bold font-['Onest'] leading-tight">
          Pool location
        </h2>
        <p className="text-zinc-600 text-base font-medium font-['Onest'] leading-relaxed">
          Where is the pool we&apos;ll be looking after?
        </p>
      </div>

      {/* Form */}
      <ReuseableForm form={form} onSubmit={onSubmit} className="flex flex-col gap-6">
        {/* Pool Address */}
        <div className="flex flex-col gap-1.5">
          <FormBase control={form.control} name="poolAddress" label="Pool Address">
            {(field) => (
              <AddressAutocomplete
                field={field}
                onPick={(place) => {
                  form.setValue("poolAddress", place.address, { shouldDirty: true, shouldValidate: true });
                  if (place.postalCode) form.setValue("postalCode", place.postalCode, { shouldDirty: true });
                  if (place.city) form.setValue("city", place.city, { shouldDirty: true });
                  setPicked({ address: place.address.trim(), lat: place.lat, lng: place.lng });
                }}
              />
            )}
          </FormBase>
          {placesEnabled() && address.trim() && !hasCoordinates && (
            <p role="status" className="text-xs font-medium text-amber-600">
              Pick a suggestion so our technicians can find the pool faster
            </p>
          )}
        </div>

        {/* Postal & City */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            control={form.control}
            name="postalCode"
            label="Postal Code"
            placeholder="e.g. 28223"
          />
          <FormInput
            control={form.control}
            name="city"
            label="City / Province"
            placeholder="e.g. Pozuelo de Alarcón, Madrid"
          />
        </div>

        {/* Gate Code */}
        <FormInput
          control={form.control}
          name="gateCode"
          label="Gate Code / Entry Instructions"
          placeholder="e.g. Side gate code is 4920, or ring bell at intercom"
        />

        {/* Notes */}
        <FormTextarea
          control={form.control}
          name="accessNotes"
          label="Access Notes for Your Certified Technician"
          placeholder="e.g. The water meter and pump room are around the back garden. Dog will be kept inside on visit days."
          rows={3}
        />

        {/* Action Row */}
        <OnboardingActionRow showBackButton={false} isLoading={isSaving} loadingText="Saving..." />
      </ReuseableForm>
    </div>
  );
};

export default Step1Location;

