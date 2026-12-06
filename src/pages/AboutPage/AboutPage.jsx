import React, { useState, useEffect } from "react";
import { LuLampDesk } from "react-icons/lu";
import { GrTechnology } from "react-icons/gr";
import { FaKey } from "react-icons/fa";
import { MdAccessTimeFilled } from "react-icons/md";
import { FaMoneyBill1Wave } from "react-icons/fa6";
import { MdEnergySavingsLeaf } from "react-icons/md";
import { GiSatelliteCommunication } from "react-icons/gi";
import { IoInformationCircle, IoClose } from "react-icons/io5";
import { LuTrainTrack } from "react-icons/lu";
import { MdRule, MdOndemandVideo } from "react-icons/md";
import {
  FaClipboardCheck,
  FaTag,
  FaListOl,
  FaHandshake,
  FaUserSlash,
  FaBan,
  FaCheckCircle,
  FaTrashAlt,
  FaPlay,
} from "react-icons/fa";
import { MdCalendarToday, MdWarningAmber, MdBlock } from "react-icons/md";
import useAuthUser from "react-auth-kit/hooks/useAuthUser";
import "./AboutPage.css";

// roles: 0 student, 1 operator, 2 TA, 3 admin, 4 super admin, 5 faculty.
// Admin (3) and super admin (4) see every video; other roles see only theirs.
// const tutorialVideos = [
//   {
//     id: "3713PO0zvlA&list=PLYvpaMsgiedk&index=6",
//     roles: [0],
//     title:
//       "Login, Signup, and  How to Book Equipment and Track Booking Status Including Equipment Information",
//   },
//   {
//     id: "DEh8_eXoP-o&list=PLYvpaMsgiedk&index=2",
//     roles: [5],
//     title: "Faculty Dashboard",
//   },
//   {
//     id: "-31UqrQIWI0&list=PLYvpaMsgiedk&index=3",
//     roles: [1],
//     title: "In-charge / Operators Dashboard",
//   },
//   {
//     id: "J885ZPBeinY&list=PLYvpaMsgiedk&index=4",
//     roles: [2],
//     title: "TA Dashboard",
//   },
//   {
//     id: "S7sWh_vXMXE&list=PLYvpaMsgiedk&index=1",
//     roles: [3],
//     title: "Admin Dashboard",
//   },
//   {
//     id: "uljBBEUenbo&list=PLYvpaMsgiedk&index=5",
//     roles: [4],
//     title: "Admin Dashboard",
//   },
// ];
const tutorialVideos = [
  {
    id: "3713PO0zvlA",
    roles: [0],
    title:
      "Login, Signup, and How to Book Equipment and Track Booking Status Including Equipment Information",
  },
  { id: "DEh8_eXoP-o", roles: [5], title: "Faculty Dashboard" },
  { id: "-31UqrQIWI0", roles: [1], title: "In-charge / Operators Dashboard" },
  { id: "J885ZPBeinY", roles: [2], title: "TA Dashboard" },
  { id: "S7sWh_vXMXE", roles: [3], title: "Admin Dashboard" },
  { id: "uljBBEUenbo", roles: [4], title: "Super Admin Dashboard" },
];

const About = () => {
  const [activeVideo, setActiveVideo] = useState(null);
  const auth = useAuthUser();
  const role = auth?.userRole;
  const visibleVideos = tutorialVideos.filter(
    (video) => role === 3 || role === 4 || video.roles.includes(role),
  );

  useEffect(() => {
    if (!activeVideo) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") setActiveVideo(null);
    };

    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [activeVideo]);

  return (
    <section className="about-container">
      {/* Enhanced animated heading */}
      <div className="heading-wrapper">
        <h1 className="main-heading">
          <span className="heading-accent"> About The Portal</span>
        </h1>
        <div className="heading-underline"></div>
      </div>

      {/* Main content card */}
      <div className="content-card">
        {/* Inspiration section */}
        <div className="section-wrapper">
          <div className="section-header">
            <div className="icon-wrapper">
              <LuLampDesk color="white" />
            </div>
            <h2 className="section-title">Inspiration</h2>
          </div>
          <p className="content-text highlight-first">
            This app simplifies the booking process, improves equipment
            availability and communication, and helps ensure fair access for
            all. Ultimately, the goal is to make the best use of the available
            analytical equipment while saving time, effort, and resources.
          </p>
        </div>

        {/* How to Use section */}
        <div className="section-wrapper">
          <div className="section-header">
            <div className="icon-wrapper">
              <MdOndemandVideo color="white" />
            </div>
            <h2 className="section-title">How to Use</h2>
          </div>
          <div className="video-grid">
            {visibleVideos.map((video) => (
              <button
                type="button"
                key={video.id}
                className="video-card"
                onClick={() => setActiveVideo(video)}
                aria-label={`Play tutorial: ${video.title}`}
              >
                <div className="video-thumb-wrapper">
                  <img
                    className="video-thumb"
                    src={`https://img.youtube.com/vi/${video.id}/hqdefault.jpg`}
                    alt={video.title}
                    loading="lazy"
                  />
                  <span className="video-play-overlay">
                    <FaPlay color="white" />
                  </span>
                </div>
                <span className="video-title">{video.title}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Benefits section */}
        <div className="section-wrapper">
          <div className="section-header">
            <div className="icon-wrapper">
              <FaKey color="white" />
            </div>
            <h2 className="section-title">Key Benefits</h2>
          </div>
          <div className="benefits-grid">
            <div className="benefit-item">
              <span className="benefit-icon">
                <MdAccessTimeFilled color="white" />
              </span>
              <span className="benefit-text">Saves Time</span>
            </div>
            <div className="benefit-item">
              <span className="benefit-icon">
                <FaMoneyBill1Wave color="white" />
              </span>
              <span className="benefit-text">Reduces Costs</span>
            </div>
            <div className="benefit-item">
              <span className="benefit-icon">
                <MdEnergySavingsLeaf color="white" />
              </span>
              <span className="benefit-text">Saves Energy</span>
            </div>
            <div className="benefit-item">
              <span className="benefit-icon">
                <GiSatelliteCommunication color="white" />
              </span>
              <span className="benefit-text">Streamlines Communication</span>
            </div>
            <div className="benefit-item">
              <span className="benefit-icon">
                <IoInformationCircle color="white" />
              </span>
              <span className="benefit-text">Get equipment Information</span>
            </div>
            <div className="benefit-item">
              <span className="benefit-icon">
                <LuTrainTrack color="white" />
              </span>
              <span className="benefit-text">Track students activity</span>
            </div>
          </div>
        </div>

        {/* Rules section */}
        <div className="section-wrapper">
          <div className="section-header">
            <div className="icon-wrapper">
              <MdRule color="white" />
            </div>
            <h2 className="section-title">Booking Rules & Guidelines</h2>
          </div>
          <ol className="rules-list">
            <li className="rule-item">
              <span className="rule-icon">
                <FaClipboardCheck color="white" />
              </span>
              <span className="rule-text">
                Provide samples as per the specified specifications and slot
                timings.
              </span>
            </li>
            <li className="rule-item">
              <span className="rule-icon">
                <FaTag color="white" />
              </span>
              <span className="rule-text">
                When submitting your sample, make sure it is properly labeled
                with complete information, including your name, sample name, and
                booking ID.
              </span>
            </li>
            <li className="rule-item">
              <span className="rule-icon">
                <FaTag color="white" />
              </span>
              <span className="rule-text">
                After receiving confirmation from your guide, you do not need to
                submit an analysis request form signed by your guide to the
                machine in-charge or caretaker. Guides can grant access
                digitally through the guide's portal.
              </span>
            </li>
            <li className="rule-item">
              <span className="rule-icon">
                <MdCalendarToday color="white" />
              </span>
              <span className="rule-text">
                Slot booking opens every alternate Wednesday at 8:30 AM.
              </span>
            </li>
            <li className="rule-item">
              <span className="rule-icon">
                <FaListOl color="white" />
              </span>
              <span className="rule-text">
                For instruments that allow only one sample per day, the first
                row entry will be considered for that day. The same rule applies
                for two- or three-sample-per-day and other day-specific
                bookings. For more information, you can visit the information
                page or you can contact the respective operator/caretaker of the
                machine
              </span>
            </li>
            <li className="rule-item">
              <span className="rule-icon">
                <MdWarningAmber color="white" />
              </span>
              <span className="rule-text">
                For paper-related comments or emergency analysis that needs to
                be completed urgently, please approach the instrument in-charge
                with a guide-approved email and supporting evidence. Verbal
                requests will not be entertained.
              </span>
            </li>
            <li className="rule-item">
              <span className="rule-icon">
                <MdBlock color="white" />
              </span>
              <span className="rule-text">
                Depending on holidays, external sample bookings, or maintenance
                schedules, the slot booking column may be blocked. Please make
                sure not to book on holidays.
              </span>
            </li>
            <li className="rule-item">
              <span className="rule-icon">
                <MdBlock color="white" />
              </span>
              <span className="rule-text">
                Depending on the booking schedule, every alternate Friday may be
                reserved for external users.
              </span>
            </li>
            <li className="rule-item">
              <span className="rule-icon">
                <FaHandshake color="white" />
              </span>
              <span className="rule-text">
                When writing your paper, make sure to properly acknowledge the
                respective sponsor of the equipment used. Full details are
                available in the Information section of the website.
              </span>
            </li>
            <li className="rule-item">
              <span className="rule-icon">
                <FaUserSlash color="white" />
              </span>
              <span className="rule-text">
                Booking for students outside the department is not allowed.
                External samples should go through the proper departmental
                guidelines as before.
              </span>
            </li>
            <li className="rule-item">
              <span className="rule-icon">
                <FaBan color="white" />
              </span>
              <span className="rule-text">
                Proxy booking on behalf of students from other labs to share
                slots is strictly prohibited and will lead to serious
                punishment. You are only allowed to book equipment for ongoing
                research work in your own lab; violations may result in
                punishment up to removal from the portal.
              </span>
            </li>
            <li className="rule-item">
              <span className="rule-icon">
                <FaCheckCircle color="white" />
              </span>
              <span className="rule-text">
                You can track your analysis completion status from your booking
                history table, and you should close the status ("Complete
                Booking") after receiving your sample and analysis data.
              </span>
            </li>
            <li className="rule-item">
              <span className="rule-icon">
                <FaTrashAlt color="white" />
              </span>
              <span className="rule-text">
                Data cleaning and sample disposal may be carried out depending
                on conditions, so make sure to collect your results and samples
                on time.
              </span>
            </li>
          </ol>
        </div>

        {/* Technology section */}
        <div className="section-wrapper">
          <div className="section-header">
            <div className="icon-wrapper">
              <GrTechnology color="white" />
            </div>
            <h2 className="section-title">Technology Stack</h2>
          </div>
          <p className="content-text">
            The front-end of the application is built with{" "}
            <span className="tech-tag react-tag">React</span>, while the
            back-end leverages the{" "}
            <span className="tech-tag express-tag">Express</span> framework.
            These technologies are trusted by leading companies like{" "}
            <span className="company-highlight">Facebook</span>,{" "}
            <span className="company-highlight">Instagram</span>,{" "}
            <span className="company-highlight">Airbnb</span>, and{" "}
            <span className="company-highlight">Netflix</span> ensuring
            performance, scalability, and modern design.
          </p>
        </div>

        {/* Quote section */}
        <div className="quote-section">
          <div className="quote-mark">"</div>
          <blockquote className="inspirational-quote">
            Simplicity is the ultimate sophistication
          </blockquote>
          <cite className="quote-author"> Leonardo da vinci</cite>
        </div>
      </div>

      {/* Video modal */}
      {activeVideo && (
        <div
          className="video-modal-overlay"
          onClick={() => setActiveVideo(null)}
        >
          <div
            className="video-modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="video-modal-close"
              onClick={() => setActiveVideo(null)}
              aria-label="Close video"
            >
              <IoClose color="white" />
            </button>
            <div className="video-modal-player-wrapper">
              <iframe
                className="video-modal-player"
                src={`https://www.youtube.com/embed/${activeVideo.id}?autoplay=1`}
                title={activeVideo.title}
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
            <p className="video-modal-title">{activeVideo.title}</p>
          </div>
        </div>
      )}
    </section>
  );
};

export default About;
