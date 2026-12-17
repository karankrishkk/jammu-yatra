
import { useEffect, useState } from "react";
import API_BASE_URL from "../api";

export default function AdminDashboard({ token, onLogout }) {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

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
