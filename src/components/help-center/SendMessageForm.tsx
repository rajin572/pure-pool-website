"use client";

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Send, CheckCircle2 } from "lucide-react";
import ReuseableForm from "@/components/ui/CustomUi/ReuseForm/ReuseableForm";
import {
  FormInput,
  FormSelect,
  FormTextarea,
  FormCheckbox,
} from "@/components/ui/CustomUi/ReuseForm/Form";
import { SelectItem } from "@/components/ui/select";
import ReusableGradientButton from "@/components/ui/CustomUi/ReusableGradientButton";
import { submitPublicLead } from "@/service/HomeService/HomeServiceApi";
import { errorMessage } from "@/lib/apiRequest";
import { useSessionUser } from "@/lib/useSessionUser";

interface ContactFormValues {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  consent: boolean;
}

/** Topic value (sent to the API) -> label shown in the select. */
const TOPIC_LABELS: Record<string, string> = {
  "General Inquiry": "General Inquiry",
  "Service & Maintenance": "Service & Routine Maintenance",
  "Equipment Issue": "Equipment Breakdown / Repair",
  "Billing & Invoices": "Billing & Invoices",
  "Water Chemistry": "Water Testing / Chemical Balance",
  "New Pool Upgrade": "Pool Upgrade / Heat Pump / Salt System",
};

export const SendMessageForm: React.FC = () => {
  const me = useSessionUser();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<ContactFormValues>({
    defaultValues: { name: me?.name || "", email: me?.email || "", phone: me?.phone || "", subject: "General Inquiry", message: "", consent: false },
  });

  // The session may load after the first render: fill name / email / phone once, without overwriting typing.
  useEffect(() => {
    if (!me) return;
    if (!form.getValues("name")) form.setValue("name", me.name || "");
    if (!form.getValues("email")) form.setValue("email", me.email || "");
    if (!form.getValues("phone")) form.setValue("phone", me.phone || "");
  }, [me, form]);

  // A plan link (/contact?plan=Gold) starts the message with that plan, so the customer only adds details.
  useEffect(() => {
    const plan = new URLSearchParams(window.location.search).get("plan")?.trim().slice(0, 80);
    if (plan && !form.getValues("message")) form.setValue("message", `I am interested in the ${plan} plan. `);
  }, [form]);

  const onSubmit = async (values: ContactFormValues) => {
    setIsSubmitting(true);
    setSubmitError(null);

    const res = await submitPublicLead({
      name: values.name,
      email: values.email,
      phone: values.phone?.trim() || undefined,
      kind: "CONTACT",
      message: `${values.subject}: ${values.message}`,
    });
    setIsSubmitting(false);
    if (res.success) {
      setIsSent(true);
      form.reset();
    } else {
      setSubmitError(errorMessage(res));
    }
  };

  return (
    <div className="w-full bg-white rounded-2xl border border-zinc-200/90 p-6 sm:p-8 shadow-2xs">
      <div className="flex flex-col gap-1.5 mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight">
          Send us a message
        </h2>
        <p className="text-sm text-zinc-500 font-medium">
          Have a question about your maintenance, billing, or equipment? Fill out the form below and our Madrid dispatch team will reply within 2 hours.
        </p>
      </div>

      {isSent ? (
        <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 flex flex-col items-center justify-center gap-3 text-center my-4">
          <CheckCircle2 className="w-10 h-10 text-emerald-600" />
          <h3 className="font-bold text-lg text-emerald-900">Message sent successfully!</h3>
          <p className="text-sm text-emerald-700 max-w-md">
            Thank you for reaching out. Our office team has received your message and will get back to you shortly.
          </p>
        </div>
      ) : (
        <ReuseableForm<ContactFormValues>
          form={form}
          onSubmit={onSubmit}
          className="flex flex-col gap-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput
              control={form.control}
              name="name"
              label="Full Name"
              placeholder="e.g. Carlos Rodriguez"
              inputClassName="h-12 bg-zinc-50 border-zinc-200 focus:border-sky-500 rounded-xl text-zinc-900 placeholder:text-zinc-400"
            />
            <FormInput
              control={form.control}
              name="email"
              label="Email Address"
              type="email"
              placeholder="carlos@example.com"
              inputClassName="h-12 bg-zinc-50 border-zinc-200 focus:border-sky-500 rounded-xl text-zinc-900 placeholder:text-zinc-400"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput
              control={form.control}
              name="phone"
              label="Phone Number (Optional)"
              type="tel"
              placeholder="+34 600 000 000"
              inputClassName="h-12 bg-zinc-50 border-zinc-200 focus:border-sky-500 rounded-xl text-zinc-900 placeholder:text-zinc-400"
            />
            <FormSelect
              control={form.control}
              name="subject"
              label="Inquiry Topic"
              placeholder="Select topic..."
              triggerClassName="h-12 bg-zinc-50 border-zinc-200 focus:border-sky-500 rounded-xl text-zinc-900"
              items={TOPIC_LABELS}
            >
              <SelectItem value="General Inquiry">General Inquiry</SelectItem>
              <SelectItem value="Service & Maintenance">Service & Routine Maintenance</SelectItem>
              <SelectItem value="Equipment Issue">Equipment Breakdown / Repair</SelectItem>
              <SelectItem value="Billing & Invoices">Billing & Invoices</SelectItem>
              <SelectItem value="Water Chemistry">Water Testing / Chemical Balance</SelectItem>
              <SelectItem value="New Pool Upgrade">Pool Upgrade / Heat Pump / Salt System</SelectItem>
            </FormSelect>
          </div>

          <FormTextarea
            control={form.control}
            name="message"
            label="How can we help?"
            placeholder="Please describe your question, pool symptom, or service request in detail..."
            rows={4}
            inputClassName="bg-zinc-50 border-zinc-200 focus:border-sky-500 rounded-xl text-zinc-900 placeholder:text-zinc-400 min-h-[120px]"
          />

          {!me && (
            <div className="pt-1">
              <FormCheckbox
                control={form.control}
                name="consent"
                label="I agree to the privacy policy and consent to Pure Pool contacting me regarding this inquiry."
              />
            </div>
          )}

          {submitError && <p className="text-sm text-red-600">{submitError}</p>}

          <div className="pt-2 flex justify-end">
            <ReusableGradientButton
              type="submit"
              disabled={isSubmitting}
              leftIcon={<Send className="w-4 h-4" />}
              className="w-full sm:w-auto px-8 h-12 text-sm sm:text-base font-bold gap-2 cursor-pointer shadow-xs"
            >
              {isSubmitting ? "Sending message..." : "Send message"}
            </ReusableGradientButton>
          </div>
        </ReuseableForm>
      )}
    </div>
  );
};

export default SendMessageForm;
