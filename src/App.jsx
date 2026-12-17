
import { useState } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";

import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import Navbar from "./components/Navbar";
import HeroSlider from "./components/HeroSlider";
import TourPackages from "./pages/TourPackages";
import Vehicles from "./pages/Vehicles";
import BookingForm from "./pages/BookingForm";
import Footer from "./components/Footer";

export default function App() {
    const navigate = useNavigate();

    const [selectedVehicle, setSelectedVehicle] = useState("");
    const [selectedPackage, setSelectedPackage] = useState("");

    const handleSelectVehicle = (vehicleName) => {
        const vehicleKeys = {
            "Toyota Innova": "innova",
            "Innova Crysta": "innova-crysta",
            "Maruti Suzuki Dzire": "dzire",
            "Honda Amaze": "amaze",
            "Force Winger": "winger"
        };

        setSelectedVehicle(vehicleKeys[vehicleName] || "");
    };

    const handleBookPackage = (packageName) => {
        const packageKeys = {
            "Patnitop": "patnitop",
            "Shiv Khori": "shiv-khori",
            "Mansar Lake": "mansar-lake"
        };

        setSelectedPackage(packageKeys[packageName] || "");
    };

    const handleLogout = () => {
        sessionStorage.removeItem("adminToken");
        navigate("/admin");
    };

    const token = sessionStorage.getItem("adminToken");

    return (
        <Routes>
            <Route
                path="/"
                element={
                    <div id="top">
                        <Navbar />
                        <HeroSlider />

                        <TourPackages onBookPackage={handleBookPackage} />

                        <Vehicles
                            onSelectVehicle={handleSelectVehicle}
                            selectedVehicleKeys={selectedVehicle}
                        />

                        <BookingForm
                            selectedPackage={selectedPackage}
                            setSelectedPackage={setSelectedPackage}
                            selectedVehicle={selectedVehicle}
                            setSelectedVehicle={setSelectedVehicle}
                        />

                        <Footer />
                    </div>
                }
            />

            <Route
                path="/admin"
                element={<AdminLogin />}
            />

            <Route
                path="/admin/dashboard"
                element={
                    token ? (
                        <AdminDashboard
                            token={token}
                            onLogout={handleLogout}
                        />
                    ) : (
                        <Navigate to="/admin" replace />
                    )
                }
            />
        </Routes>
    );
}
