
import { Suspense } from "react";
import BookingClient from "./BookingClient";

export default function Page() {
  return (
    <Suspense
      fallback={
        <main className="booking-page">
          <div className="dashboard-wrapper">
            <div
              style={{
                padding: "40px",
                textAlign: "center",
                color: "#34d399",
              }}
            >
              <h2>🏸 Loading Booking Page...</h2>
              <p>Please wait...</p>
            </div>
          </div>
        </main>
      }
    >
      <BookingClient />
    </Suspense>
  );
}
