import React, { useState } from "react";
import { Home, Info, HelpCircle, Menu, Globe } from "react-feather";
import { Link, useLocation } from "react-router-dom";
import "./VerticalNavbar.css";

const navItems = [
  { icon: <Home size={22} />, label: "Home", to: "/" },
  { icon: <Info size={22} />, label: "About", to: "/about" },
  { icon: <HelpCircle size={22} />, label: "How to Use", to: "/how-to-use" },
];

export default function VerticalNavbar() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  const handleNavClick = () => setOpen(false);

  return (
    <>
      <button
        className="vertical-navbar__hamburger"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
      >
        <Menu size={26} color="#1e293b" />
      </button>

      <nav
        className={`vertical-navbar${open ? " vertical-navbar--open" : ""}`}
        onClick={() => open && setOpen(false)}
      >
        <ul
          className="vertical-navbar__menu"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="vertical-navbar__brand">
            <Link to="/" className="vertical-navbar__link vertical-navbar__brand-link" tabIndex={0} onClick={handleNavClick}>
              <div className="vertical-navbar__brand-badge">
                <Globe size={20} />
              </div>
              <span className="vertical-navbar__tooltip">Indian Climate Analysis</span>
            </Link>
          </div>

          {navItems.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <li className="vertical-navbar__item" key={item.label}>
                <Link
                  to={item.to}
                  className={`vertical-navbar__link${isActive ? " vertical-navbar__link--active" : ""}`}
                  tabIndex={0}
                  onClick={handleNavClick}
                >
                  {item.icon}
                  <span className="vertical-navbar__tooltip">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {open && <div className="vertical-navbar__overlay" onClick={() => setOpen(false)} />}
    </>
  );
}
