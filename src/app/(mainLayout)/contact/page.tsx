import React from "react";
import { Metadata } from "next";
import Container from "@/components/ui/CustomUi/Container";
import ContactMethodsGrid from "@/components/help-center/ContactMethodsGrid";
import HoursAndLocationCard from "@/components/help-center/HoursAndLocationCard";
import SendMessageForm from "@/components/help-center/SendMessageForm";

export const metadata: Metadata = {
  title: "Contact Us | Pure Pool",
  description: "Get in touch with the Pure Pool Madrid team by phone, WhatsApp, email or the contact form.",
};

export default function ContactPage() {
  return (
    <main className="w-full min-h-screen bg-[#F8F9FA] pb-24">
      <div className="w-full bg-[#041D37] h-20 sm:h-24 shadow-xs" />

      <div className="w-full pt-10 sm:pt-14">
        <Container>
          <div className="flex flex-col gap-8 sm:gap-10">
            <div>
              <h1 className="text-zinc-900 text-2xl sm:text-3xl font-bold tracking-tight">Contact us</h1>
              <p className="text-zinc-600 text-sm sm:text-base font-medium mt-1">
                Questions about our maintenance plans or your pool? Reach the Madrid team any way you like.
              </p>
            </div>

            <ContactMethodsGrid />
            <HoursAndLocationCard />
            <SendMessageForm />
          </div>
        </Container>
      </div>
    </main>
  );
}
