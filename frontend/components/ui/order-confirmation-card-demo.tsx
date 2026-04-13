"use client";

import React from "react";
import { useRouter } from "next/navigation";

import { OrderConfirmationCard } from "@/components/ui/order-confirmation-card";

const OrderConfirmationCardDemo = () => {
  const router = useRouter();

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
      <OrderConfirmationCard
        orderId="57625869"
        paymentMethod="Apple Pay"
        dateTime="01/02/24 23:46"
        totalAmount="$ 129"
        onGoToAccount={() => router.push("/marketplace/orders")}
      />
    </div>
  );
};

export default OrderConfirmationCardDemo;
