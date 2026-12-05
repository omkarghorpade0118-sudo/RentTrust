/* ==========================================================
   RentTrust – seed data (front-end only; replace with REST APIs
   from the Spring Boot backend when it is connected)
   ========================================================== */

const SEED_PROPERTIES = [
  { id: 1, title: "Sunny 2BHK near Karve Road", city: "Pune", locality: "Kothrud", type: "Apartment",
    bhk: 2, area: 1050, rent: 24000, deposit: 72000, furnishing: "Semi-furnished", verified: true,
    owner: "Rajesh Deshmukh", available: "Immediately", posted: "2 days ago", floor: "3rd of 6",
    amenities: ["Lift", "Covered parking", "24x7 water", "Gym", "Power backup"],
    grad: "linear-gradient(135deg,#0f4c5c,#2a9d8f)", icon: "🏢",
    desc: "Bright corner flat with cross ventilation, close to schools, markets and the BRT corridor." },

  { id: 2, title: "Modern 3BHK Villa with Garden", city: "Pune", locality: "Baner", type: "Villa",
    bhk: 3, area: 1800, rent: 52000, deposit: 150000, furnishing: "Furnished", verified: true,
    owner: "Sneha Kulkarni", available: "1 Jan 2027", posted: "Today", floor: "Ground + 1",
    amenities: ["Private garden", "Car parking x2", "Modular kitchen", "Security", "Pet friendly"],
    grad: "linear-gradient(135deg,#ff6b4a,#f4b942)", icon: "🏡",
    desc: "Independent villa with lawn, fully furnished and ready to move in. Quiet society, close to IT parks." },

  { id: 3, title: "Affordable 1BHK for Students", city: "Ahilyanagar", locality: "Savedi", type: "Apartment",
    bhk: 1, area: 560, rent: 7500, deposit: 15000, furnishing: "Unfurnished", verified: false,
    owner: "Vilas Shinde", available: "Immediately", posted: "1 week ago", floor: "1st of 3",
    amenities: ["Water tank", "Bike parking", "CCTV"],
    grad: "linear-gradient(135deg,#2a9d8f,#8ecae6)", icon: "🏠",
    desc: "Simple, clean 1BHK walking distance from college and bus stand. Ideal for students and singles." },

  { id: 4, title: "Premium 2BHK Sea-facing Flat", city: "Mumbai", locality: "Bandra West", type: "Apartment",
    bhk: 2, area: 980, rent: 120000, deposit: 480000, furnishing: "Furnished", verified: true,
    owner: "Farhan Mirza", available: "15 Dec 2026", posted: "3 days ago", floor: "12th of 20",
    amenities: ["Sea view", "Concierge", "Swimming pool", "Lift", "Visitor parking"],
    grad: "linear-gradient(135deg,#1d3557,#457b9d)", icon: "🌊",
    desc: "Premium high-rise flat with a sea-facing balcony and 24x7 concierge service." },

  { id: 5, title: "Compact Studio in HSR Layout", city: "Bengaluru", locality: "HSR Layout", type: "Studio",
    bhk: 1, area: 420, rent: 18000, deposit: 36000, furnishing: "Furnished", verified: true,
    owner: "Priya Nair", available: "Immediately", posted: "5 days ago", floor: "2nd of 4",
    amenities: ["High-speed internet", "Housekeeping on request", "Lift"],
    grad: "linear-gradient(135deg,#7b2cbf,#c77dff)", icon: "🛋️",
    desc: "Fully furnished studio for working professionals. Walkable to cafes and tech offices." },

  { id: 6, title: "Spacious 3BHK Family Home", city: "Pune", locality: "Hadapsar", type: "Apartment",
    bhk: 3, area: 1420, rent: 32000, deposit: 96000, furnishing: "Semi-furnished", verified: false,
    owner: "Anil Gaikwad", available: "1 Feb 2027", posted: "4 days ago", floor: "5th of 9",
    amenities: ["Lift", "Park", "Clubhouse", "Covered parking"],
    grad: "linear-gradient(135deg,#f4a261,#e76f51)", icon: "👨‍👩‍👧",
    desc: "Large family flat with two balconies, near hospitals and schools." },

  { id: 7, title: "Independent Row House", city: "Bengaluru", locality: "Whitefield", type: "Independent House",
    bhk: 2, area: 1300, rent: 28000, deposit: 84000, furnishing: "Unfurnished", verified: true,
    owner: "Mohan Reddy", available: "Immediately", posted: "1 day ago", floor: "G + 1",
    amenities: ["Terrace", "Parking", "Borewell water", "Backyard"],
    grad: "linear-gradient(135deg,#386641,#6a994e)", icon: "🌿",
    desc: "Row house with terrace and private backyard, close to ITPL and schools." },

  { id: 8, title: "Cozy 1BHK near Shivaji Chowk", city: "Ahilyanagar", locality: "Kapil Nagar", type: "Apartment",
    bhk: 1, area: 620, rent: 8500, deposit: 17000, furnishing: "Semi-furnished", verified: true,
    owner: "Sunita Joshi", available: "Immediately", posted: "Today", floor: "2nd of 4",
    amenities: ["Lift", "Water 24x7", "Parking"],
    grad: "linear-gradient(135deg,#ff9f1c,#ffbf69)", icon: "🏘️",
    desc: "Well-maintained 1BHK in a central locality with easy access to markets and transport." }
];

/* Sample agreement text: the AI extraction runs on this (regex-based demo). */
const SAMPLE_AGREEMENT = `RENTAL AGREEMENT
Property: Sunny 2BHK near Karve Road, Kothrud, Pune
Landlord: Rajesh Deshmukh   Tenant: Aarav Patil

1. Monthly rent amount: ₹24,000 payable on or before the 5th of each month.
2. Security deposit: ₹72,000, refundable at the end of the tenancy after lawful deductions.
3. Lease duration: 11 months from 1 January 2027.
4. Notice period: 1 month (30 days) written notice by either party.
5. Maintenance charges of ₹1,500 per month are payable by the tenant.`;

const DEMO_ACCOUNTS = [
  { role: "tenant", name: "Aarav Patil", email: "tenant@renttrust.in", password: "tenant123" },
  { role: "landlord", name: "Rajesh Deshmukh", email: "landlord@renttrust.in", password: "landlord123" },
  { role: "admin", name: "Platform Admin", email: "admin@renttrust.in", password: "admin123" }
];

const INSPECTION_ITEMS = ["Walls & paint", "Flooring", "Kitchen fittings", "Bathroom fittings", "Windows & doors", "Electrical points"];
const CONDITION_RANK = { Excellent: 4, Good: 3, Fair: 2, Damaged: 1 };