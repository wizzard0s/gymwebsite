import React from 'react';
import '../styles/ContentScroll.css';

function ContentScroll() {
  return (
    <div className="content-scroll">
      <section id="home" className="section hero-section">
        <div className="section-content">
          <h1 className="hero-title">Transform Your Body</h1>
          <p className="hero-subtitle">Build strength, endurance, and confidence</p>
          <button className="cta-button">Join Now</button>
        </div>
      </section>

      <section id="about" className="section about-section">
        <h2>About Our Gym</h2>
        <p>
          Welcome to the ultimate fitness destination. Our state-of-the-art facility is equipped 
          with the latest equipment and staffed by certified personal trainers dedicated to helping 
          you achieve your fitness goals.
        </p>
        <div className="features">
          <div className="feature-card">
            <span className="feature-icon">🏋️</span>
            <h3>Weight Training</h3>
            <p>Complete free weights and machine collection</p>
          </div>
          <div className="feature-card">
            <span className="feature-icon">🧘</span>
            <h3>Flexibility & Wellness</h3>
            <p>Yoga, pilates, and stretching classes</p>
          </div>
          <div className="feature-card">
            <span className="feature-icon">🏃</span>
            <h3>Cardio Zone</h3>
            <p>Modern treadmills, bikes, and elliptical machines</p>
          </div>
        </div>
      </section>

      <section id="classes" className="section classes-section">
        <h2>Our Classes</h2>
        <div className="classes-grid">
          <div className="class-card">
            <h3>Strength Training</h3>
            <p>Monday, Wednesday, Friday • 6:00 PM</p>
            <p className="class-description">Build muscle and increase your strength with our expert trainers.</p>
          </div>
          <div className="class-card">
            <h3>HIIT Workout</h3>
            <p>Tuesday, Thursday, Saturday • 7:00 PM</p>
            <p className="class-description">High-intensity interval training for maximum fat burn.</p>
          </div>
          <div className="class-card">
            <h3>Yoga & Mindfulness</h3>
            <p>Daily • 9:00 AM</p>
            <p className="class-description">Find balance and flexibility with guided yoga sessions.</p>
          </div>
          <div className="class-card">
            <h3>Spin Class</h3>
            <p>Monday, Wednesday, Friday • 5:30 PM</p>
            <p className="class-description">High-energy cycling class with motivating music.</p>
          </div>
        </div>
      </section>

      <section id="pricing" className="section pricing-section">
        <h2>Membership Pricing</h2>
        <div className="pricing-grid">
          <div className="pricing-card">
            <h3>Basic</h3>
            <p className="price">$29<span>/month</span></p>
            <ul className="pricing-features">
              <li>✓ Gym access</li>
              <li>✓ Equipment use</li>
              <li>✗ Personal training</li>
              <li>✗ Classes included</li>
            </ul>
            <button className="pricing-button">Select Plan</button>
          </div>
          <div className="pricing-card featured">
            <h3>Premium</h3>
            <p className="price">$59<span>/month</span></p>
            <ul className="pricing-features">
              <li>✓ Gym access</li>
              <li>✓ Equipment use</li>
              <li>✓ 2 personal training sessions</li>
              <li>✓ Classes included</li>
            </ul>
            <button className="pricing-button">Select Plan</button>
          </div>
          <div className="pricing-card">
            <h3>Elite</h3>
            <p className="price">$99<span>/month</span></p>
            <ul className="pricing-features">
              <li>✓ Gym access</li>
              <li>✓ Equipment use</li>
              <li>✓ Unlimited personal training</li>
              <li>✓ All classes</li>
            </ul>
            <button className="pricing-button">Select Plan</button>
          </div>
        </div>
      </section>

      <section id="contact" className="section contact-section">
        <h2>Get In Touch</h2>
        <div className="contact-content">
          <div className="contact-info">
            <p><strong>Address:</strong> 123 Fitness Street, Gym City, GC 12345</p>
            <p><strong>Phone:</strong> (555) 123-4567</p>
            <p><strong>Email:</strong> info@gymfit.com</p>
            <p><strong>Hours:</strong> Mon-Fri 6am-10pm, Sat-Sun 8am-8pm</p>
          </div>
          <form className="contact-form">
            <input type="text" placeholder="Your Name" required />
            <input type="email" placeholder="Your Email" required />
            <textarea placeholder="Your Message" rows="5" required></textarea>
            <button type="submit" className="submit-button">Send Message</button>
          </form>
        </div>
      </section>
    </div>
  );
}

export default ContentScroll;
