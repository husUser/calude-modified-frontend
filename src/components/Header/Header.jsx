import React, { useState } from "react";
import { Navbar, Nav, NavDropdown, Container, Button } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import useSignOut from "react-auth-kit/hooks/useSignOut";
import useAuthUser from "react-auth-kit/hooks/useAuthUser";
import classes from "./Header.module.css";
import "bootstrap/dist/css/bootstrap.min.css";

function DashboardHeader() {
  const signOut = useSignOut();
  const navigate = useNavigate();
  const auth = useAuthUser();
  const role = auth?.userRole;
  // Controlled so that picking an item from a dropdown also closes the mobile menu.
  const [expanded, setExpanded] = useState(false);

  const logOut = () => {
    signOut();
    navigate("/login");
  };

  // 0 user (default)
  // 1 lab technician  (operator)
  // 2  TA
  // 3  admin
  // 4  super-admin
  // 5   professor

  // Admin and super admin: the equipment pages share one dropdown so the
  // header stays short.
  const equipmentMenu = {
    label: "Equipment related",
    children: [
      { to: "/addEquipments", label: "Add Equipment" },
      { to: "/addFundingAgency", label: "Funding Agency" },
      { to: "/EquipStatusUpdate", label: "Alter Equipment Status" },
      { to: "/blockBooking", label: "Block Booking" },
    ],
  };

  const navLinks = {
    0: [
      { to: "/dashboard", label: "Home" },
      { to: "/myBookings", label: "My Booking" },
      // { to: "/information", label: "Information" },
    ],
    1: [
      { to: "/dashboard", label: "Home" },
      { to: "/blockBooking", label: "Block Booking" },
      { to: "/EquipStatusUpdate", label: "Alter Equipment Status" },
      { to: "/operatorList", label: "Operator Dashboard" },
      { to: "/addEquipments", label: "Add Equipment" },
      { to: "/notification", label: "Notification" },
      { to: "/myBookings", label: "My Booking" },
      { to: "/generateReport", label: "Report" },
      // { to: "/information", label: "Information" },
    ],
    2: [
      { to: "/dashboard", label: "Home" },
      { to: "/operatorList", label: "Operator Dashboard" },
      { to: "/notification", label: "Notification" },
      // { to: "/information", label: "Information" },
    ],
    3: [
      { to: "/dashboard", label: "Home" },
      equipmentMenu,
      {
        label: "User related",
        children: [
          { to: "/addProfessors", label: "Add Faculty" },
          { to: "/ListOfAllUsers", label: "All Users" },
          { to: "/userRoleUpdate", label: "Privilege" },
        ],
      },
      // { to: "/deleteOldData", label: "Clean Old Data" },
      { to: "/notification", label: "Notification" },
      // { to: "/information", label: "Information" },
      { to: "/myBookings", label: "My Booking" },
      { to: "/generateReport", label: "Report" },
    ],
    4: [
      { to: "/dashboard", label: "Home" },
      equipmentMenu,
      {
        label: "User related",
        children: [
          { to: "/addProfessors", label: "Add Faculty" },
          { to: "/ListOfAllUsers", label: "All Users" },
          { to: "/userRoleUpdate", label: "Privilege" },
          { to: "/verifyStudent", label: "Verify Student" },
        ],
      },
      // { to: "/deleteOldData", label: "Clean Old Data" },
      { to: "/notification", label: "Notification" },
      // { to: "/information", label: "Information" },
      { to: "/myBookings", label: "My Booking" },
      { to: "/generateReport", label: "Report" },
    ],
    5: [
      { to: "/ProfessorDashboard", label: "Faculty Dashboard" },
      // { to: "/information", label: "Information" },
    ],
  };

  const commonLinks = [
    // { to: "https://ch.iitr.ac.in/", label: "Department Site", external: true },
    { to: "/ack", label: "Acknowledgement" },
    { to: "/about", label: "About" },
    { to: "/information", label: "Information" },
    { to: "/contactForCode", label: "ContactUs" },
  ];

  return (
    <Navbar
      expand="lg"
      className={`shadow-sm ${classes.navbar}`}
      variant="dark"
      sticky="top"
      collapseOnSelect
      expanded={expanded}
      onToggle={setExpanded}
    >
      <Container fluid className={classes.container}>
        {/* <Navbar.Brand as={Link} to="/dashboard" className={classes.brand}>
          Booking Portal
        </Navbar.Brand> */}

        <Navbar.Toggle
          aria-controls="main-navbar-nav"
          className={classes.navbarToggler}
        >
          <span className="navbar-toggler-icon" />
        </Navbar.Toggle>

        <Navbar.Collapse
          id="main-navbar-nav"
          className={classes.navbarCollapse}
        >
          <Nav className={`${classes.navLinks} me-auto`}>
            {navLinks[role]?.map((link, index) =>
              link.children ? (
                <NavDropdown
                  key={index}
                  title={link.label}
                  id={`nav-group-${index}`}
                  className={classes.group}
                  menuVariant="dark"
                >
                  {link.children.map((child) => (
                    <NavDropdown.Item
                      key={child.to}
                      as={Link}
                      to={child.to}
                      className={classes.groupItem}
                      onClick={() => setExpanded(false)}
                    >
                      {child.label}
                    </NavDropdown.Item>
                  ))}
                </NavDropdown>
              ) : link.external ? (
                <Nav.Link
                  key={index}
                  href={link.to}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={classes.link}
                >
                  {link.label}
                </Nav.Link>
              ) : (
                <Nav.Link
                  key={index}
                  as={Link}
                  to={link.to}
                  className={classes.link}
                >
                  {link.label}
                </Nav.Link>
              ),
            )}

            {commonLinks
              .filter((link) => link.to !== "/about" || role !== undefined)
              .map((link, index) =>
              link.external ? (
                <Nav.Link
                  key={`common-${index}`}
                  href={link.to}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={classes.link}
                >
                  {link.label}
                </Nav.Link>
              ) : (
                <Nav.Link
                  key={`common-${index}`}
                  as={Link}
                  to={link.to}
                  className={classes.link}
                >
                  {link.label}
                </Nav.Link>
              ),
            )}
          </Nav>

          {role !== undefined && (
            <div className={classes.userSection}>
              <span className={classes.welcomeText}>
                Welcome, <strong>{auth?.userName}</strong>
              </span>

              <Button
                variant="danger"
                size="sm"
                onClick={logOut}
                className={classes.logoutButton}
              >
                Log Out
              </Button>
            </div>
          )}
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

export default DashboardHeader;
