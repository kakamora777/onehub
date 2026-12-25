export interface EmergencyContact {
  id: string;
  label: string;
  number: string;
  category: "National" | "Medical" | "Police" | "Fire" | "Disaster" | "Support";
  description: string;
  coverage: string;
  officialSource: string;
}

export const nationalEmergencyContacts: EmergencyContact[] = [
  {
    id: "em-112",
    label: "National Emergency Number (ERSS)",
    number: "112",
    category: "National",
    description: "Single pan-India emergency response number for police, fire, and medical emergencies.",
    coverage: "India (Pan-India)",
    officialSource: "https://112.gov.in/",
  },
  {
    id: "em-108",
    label: "Ambulance & Medical Emergency",
    number: "108",
    category: "Medical",
    description: "Emergency medical ambulance service available across most Indian states.",
    coverage: "India (State availability varies)",
    officialSource: "https://nhm.gov.in/",
  },
  {
    id: "em-100",
    label: "Police Control Room",
    number: "100",
    category: "Police",
    description: "Direct police emergency line (integrated with 112 in most regions).",
    coverage: "India",
    officialSource: "https://112.gov.in/",
  },
  {
    id: "em-101",
    label: "Fire & Rescue Services",
    number: "101",
    category: "Fire",
    description: "Emergency fire and rescue response helpline.",
    coverage: "India",
    officialSource: "https://112.gov.in/",
  },
  {
    id: "em-1078",
    label: "NDMA Disaster Management Helpline",
    number: "1078",
    category: "Disaster",
    description: "National Disaster Management Authority helpline for disaster alerts and coordination.",
    coverage: "India",
    officialSource: "https://ndma.gov.in/",
  },
  {
    id: "em-1098",
    label: "Childline Emergency Support",
    number: "1098",
    category: "Support",
    description: "24×7 emergency helpline for children in need of care and protection.",
    coverage: "India",
    officialSource: "https://wcd.gov.in/",
  },
  {
    id: "em-181",
    label: "Women Helpline",
    number: "181",
    category: "Support",
    description: "24×7 helpline for women seeking emergency assistance and support.",
    coverage: "India",
    officialSource: "https://wcd.gov.in/",
  },
  {
    id: "em-1930",
    label: "Cyber Crime Financial Fraud Helpline",
    number: "1930",
    category: "Police",
    description: "Report online financial fraud immediately through the national cyber crime helpline.",
    coverage: "India",
    officialSource: "https://cybercrime.gov.in/",
  },
];
