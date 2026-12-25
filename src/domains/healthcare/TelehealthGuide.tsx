import { ArrowUpRight, HeartPulse, ShieldCheck, Stethoscope } from "lucide-react";

export function TelehealthGuide() {
  return (
    <section className="section-block telehealth-section" id="telehealth-access">
      <div className="section-heading">
        <div>
          <div className="eyebrow">ONEHEALTH · TELEMEDICINE</div>
          <h2>Telehealth access for rural communities</h2>
        </div>
        <span className="sample-chip">Access guide</span>
      </div>
      <p className="telehealth-intro">
        Explore an official online-care route, with an assisted option for people who have limited connectivity or need help using a smartphone.
      </p>
      <div className="telehealth-grid">
        <article className="content-card telehealth-path">
          <div className="telehealth-path-icon"><HeartPulse size={19} /></div>
          <div className="eyebrow">USE A PHONE OR COMPUTER</div>
          <h3>Check online consultation options</h3>
          <p>
            Visit eSanjeevani, the Government of India telemedicine portal, to review the options currently available to you. Follow the portal’s own instructions and confirm availability for your location.
          </p>
          <a className="button button-primary" href="https://esanjeevani.mohfw.gov.in/" target="_blank" rel="noreferrer">
            Open official eSanjeevani <ArrowUpRight size={15} />
          </a>
        </article>
        <article className="content-card telehealth-path telehealth-assisted">
          <div className="telehealth-path-icon"><Stethoscope size={19} /></div>
          <div className="eyebrow">NEED CONNECTIVITY OR DEVICE HELP?</div>
          <h3>Ask about assisted teleconsultation</h3>
          <p>
            Contact a local ASHA/community health worker or public health facility and ask whether they can help you connect to a teleconsultation. Assistance and availability vary by area; call or visit to confirm.
          </p>
          <span className="telehealth-access-note">
            <ShieldCheck size={15} /> No patient details are collected by this guide.
          </span>
        </article>
      </div>
      <div className="telehealth-checklist">
        <strong>Before a consultation</strong>
        <span>
          Use a private place if possible. Keep questions and any relevant reports or medicine packaging ready to show the clinician; only share what you’re comfortable sharing through the official service.
        </span>
      </div>
      <div className="health-note">
        <ShieldCheck size={18} />
        <span>
          This guide does not diagnose or treat conditions, arrange consultations, or confirm provider availability or fees. For an emergency or rapidly worsening symptoms, seek urgent local medical care or dial 112 instead of waiting for an online consultation.
        </span>
      </div>
    </section>
  );
}
