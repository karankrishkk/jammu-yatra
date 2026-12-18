
import { useEffect, useState } from "react";
import API_BASE_URL from "../api";

// Convert VAPID public key into the format required by the browser
function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - base64String.length % 4) % 4);

    const base64 = (base64String + padding)
        .replace(/-/g, "+")
        .replace(/_/g, "/");

    const rawData = window.atob(base64);

    return Uint8Array.from(
        [...rawData].map((char) => char.charCodeAt(0))
    );
}

export default function AdminDashboard({ token, onLogout }) {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Notification states
    const [notificationEnabled, setNotificationEnabled] = useState(false);
    const [notificationLoading, setNotificationLoading] = useState(false);
    const [notificationMessage, setNotificationMessage] = useState("");

    // Check existing notification subscription
    useEffect(() => {
        const checkNotificationStatus = async () => {
            try {
                if (!("serviceWorker" in navigator)) return;

                const registration = await navigator.serviceWorker.ready;
                const subscription =
                    await registration.pushManager.getSubscription();

                setNotificationEnabled(Boolean(subscription));
            } catch (error) {
                console.error("Notification status check failed:", error);
            }
        };

        checkNotificationStatus();
    }, []);

    // Fetch all bookings from backend
    useEffect(() => {
        const fetchBookings = async () => {
            setLoading(true);
            setError("");

            try {
                const response = await fetch(`${API_BASE_URL}/api/bookings`, {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });

                const data = await response.json();

                if (!response.ok) {
                    setError(data.message || "Bookings load failed!");
                    return;
                }

                setBookings(
                    Array.isArray(data.bookings) ? data.bookings : []
                );

            } catch {
                setError("Server se connection nahi ho pa raha!");
            } finally {
                setLoading(false);
            }
        };

        fetchBookings();
    }, [token]);

    // Enable browser push notifications
    const enableNotifications = async () => {
        setNotificationLoading(true);
        setNotificationMessage("");

        try {
            if (!("Notification" in window)) {
                throw new Error("This browser does not support notifications!");
            }

            if (!("serviceWorker" in navigator)) {
                throw new Error("Service Worker is not supported!");
            }

            const permission = await Notification.requestPermission();

            if (permission !== "granted") {
                throw new Error(
                    "Notification permission was not granted. Please allow notifications in browser settings."
                );
            }

            // Wait until Service Worker is ready
            const registration = await navigator.serviceWorker.ready;

            // Get public VAPID key from backend
            const keyResponse = await fetch(
                `${API_BASE_URL}/api/notifications/public-key`
            );

            const keyData = await keyResponse.json();

            if (!keyResponse.ok || !keyData.publicKey) {
                throw new Error(
                    keyData.message || "Could not get notification public key!"
                );
            }

            // Check whether this browser already has a subscription
            let subscription =
                await registration.pushManager.getSubscription();

            // Create a new subscription if one does not exist
            if (!subscription) {
                subscription = await registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: urlBase64ToUint8Array(
                        keyData.publicKey
                    )
                });
            }

            // Save subscription in backend
            const response = await fetch(
                `${API_BASE_URL}/api/notifications/subscribe`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify(subscription.toJSON())
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Could not save notification subscription!"
                );
            }

            setNotificationEnabled(true);
            setNotificationMessage("Notifications enabled successfully!");

        } catch (error) {
            console.error("Enable notification error:", error);
            setNotificationMessage(error.message || "Could not enable notifications!");

        } finally {
            setNotificationLoading(false);
        }
    };

    // Disable browser push notifications
    const disableNotifications = async () => {
        setNotificationLoading(true);
        setNotificationMessage("");

        try {
            const registration = await navigator.serviceWorker.ready;

            const subscription =
                await registration.pushManager.getSubscription();

            if (!subscription) {
                setNotificationEnabled(false);
                setNotificationMessage("Notifications are already disabled!");
                return;
            }

            // Remove subscription from backend
            const response = await fetch(
                `${API_BASE_URL}/api/notifications/subscribe`,
                {
                    method: "DELETE",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        endpoint: subscription.endpoint
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Could not disable notifications!"
                );
            }

            // Remove subscription from this browser
            await subscription.unsubscribe();

            setNotificationEnabled(false);
            setNotificationMessage("Notifications disabled successfully!");

        } catch (error) {
            console.error("Disable notification error:", error);
            setNotificationMessage(error.message || "Could not disable notifications!");

        } finally {
            setNotificationLoading(false);
        }
    };

    // Update booking status
    const updateBookingStatus = async (id, status) => {
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/bookings/${id}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({ status })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || "Status update failed!");
                return;
            }

            alert(data.message);

            setBookings((previousBookings) =>
                previousBookings.map((booking) =>
                    booking._id === id
                        ? { ...booking, status }
                        : booking
                )
            );

        } catch {
            alert("Server se connection nahi ho pa raha!");
        }
    };

    // Delete booking
    const deleteBooking = async (id) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this booking?"
        );

        if (!confirmDelete) return;

        try {
            const response = await fetch(
                `${API_BASE_URL}/api/bookings/${id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || "Booking deletion failed!");
                return;
            }

            alert(data.message);

            setBookings((previousBookings) =>
                previousBookings.filter(
                    (booking) => booking._id !== id
                )
            );

        } catch {
            alert("Server se connection nahi ho pa raha!");
        }
    };

    return (
        <div className="container-fluid min-vh-100 bg-light p-2 p-md-4">

            <h2>
                Jammu Yatra Admin Dashboard
            </h2>

            <div className="d-flex justify-content-between align-items-center mb-4">
                <p className="mb-0 fst-italic bg-warning shadow px-2 py-1 rounded-1">
                    Welcome Kapil!
                </p>

                <button
                    className="btn btn-outline-danger"
                    onClick={onLogout}
                >
                    Logout
                </button>
            </div>

            {/* Browser Notification Settings */}
            <div className="card shadow-sm p-3 mb-4">
                <h5 className="fw-bold">
                    Browser Notifications
                </h5>

                <p className="mb-2">
                    Get notified when a new customer booking arrives.
                </p>

                <div>
                    {notificationEnabled ? (
                        <button
                            className="btn btn-outline-danger"
                            onClick={disableNotifications}
                            disabled={notificationLoading}
                        >
                            {notificationLoading
                                ? "Please wait..."
                                : "Disable Notifications"}
                        </button>
                    ) : (
                        <button
                            className="btn btn-primary"
                            onClick={enableNotifications}
                            disabled={notificationLoading}
                        >
                            {notificationLoading
                                ? "Please wait..."
                                : "Enable Notifications"}
                        </button>
                    )}
                </div>

                {notificationMessage && (
                    <p className="mt-2 mb-0">
                        {notificationMessage}
                    </p>
                )}
            </div>

            {/* Booking Statistics */}
            <div className="row g-3">

                <div className="col-6 col-md-3">
                    <div className="card shadow-sm p-3 bg-primary-subtle">
                        <h6>Total Bookings</h6>
                        <h3>{bookings.length}</h3>
                    </div>
                </div>

                <div className="col-6 col-md-3">
                    <div className="card shadow-sm p-3 bg-success-subtle">
                        <h6>Pending Bookings</h6>
                        <h3>
                            {bookings.filter(
                                (booking) => booking.status === "Pending"
                            ).length}
                        </h3>
                    </div>
                </div>

                <div className="col-6 col-md-3">
                    <div className="card shadow-sm p-3 bg-info-subtle">
                        <h6>Confirmed Bookings</h6>
                        <h3>
                            {bookings.filter(
                                (booking) => booking.status === "Confirmed"
                            ).length}
                        </h3>
                    </div>
                </div>

                <div className="col-6 col-md-3">
                    <div className="card shadow-sm p-3 bg-warning-subtle">
                        <h6>Cancelled Bookings</h6>
                        <h3>
                            {bookings.filter(
                                (booking) => booking.status === "Cancelled"
                            ).length}
                        </h3>
                    </div>
                </div>

            </div>

            {/* Manage Bookings */}
            <div className="mt-3">
                <h4 className="fw-bold mb-3">
                    Manage Bookings
                </h4>

                <div className="table-responsive">
                    <table
                        className="table table-bordered table-hover bg-white text-center align-middle"
                        style={{ minWidth: "750px" }}
                    >
                        <thead className="table-dark">
                            <tr>
                                <th>Customer</th>
                                <th>Mobile</th>
                                <th>Package</th>
                                <th>Vehicle</th>
                                <th>Status</th>
                                <th className="text-nowrap" style={{ width: "1%" }}>
                                    Actions
                                </th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="6">Loading bookings...</td>
                                </tr>
                            ) : error ? (
                                <tr>
                                    <td colSpan="6" className="text-danger">
                                        {error}
                                    </td>
                                </tr>
                            ) : bookings.length === 0 ? (
                                <tr>
                                    <td colSpan="6">No bookings found.</td>
                                </tr>
                            ) : (
                                bookings.map((booking) => (
                                    <tr key={booking._id}>
                                        <td>{booking.customerName}</td>
                                        <td>{booking.mobile}</td>
                                        <td>{booking.package}</td>
                                        <td>{booking.vehicle}</td>
                                        <td>{booking.status}</td>

                                        <td className="text-nowrap" style={{ width: "1%" }}>
                                            <div className="d-flex flex-column flex-sm-row gap-2 align-items-stretch align-items-sm-center">

                                                <button
                                                    className="btn btn-success btn-sm"
                                                    onClick={() =>
                                                        updateBookingStatus(
                                                            booking._id,
                                                            "Confirmed"
                                                        )
                                                    }
                                                >
                                                    Confirm
                                                </button>

                                                <button
                                                    className="btn btn-warning btn-sm"
                                                    onClick={() =>
                                                        updateBookingStatus(
                                                            booking._id,
                                                            "Cancelled"
                                                        )
                                                    }
                                                >
                                                    Cancel
                                                </button>

                                                <button
                                                    className="btn btn-danger btn-sm"
                                                    onClick={() =>
                                                        deleteBooking(booking._id)
                                                    }
                                                >
                                                    Delete
                                                </button>

                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>

                    </table>
                </div>
            </div>

        </div>
    );
}
