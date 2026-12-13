import express from 'express';
import nodemailer from 'nodemailer';

const router = express.Router();

// Create email transporter using Gmail
const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER, // Your Gmail address
      pass: process.env.EMAIL_PASS  // Your Gmail App Password
    }
  });
};

// POST /api/contact - Handle contact form submissions
router.post('/contact', async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;

    // Validate required fields
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ 
        error: 'Alla obligatoriska fält måste fyllas i' 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        error: 'Ogiltig e-postadress' 
      });
    }

    // Check if email credentials are configured
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.error('❌ Email credentials not configured');
      return res.status(500).json({ 
        error: 'E-postkonfiguration saknas på servern' 
      });
    }

    const transporter = createTransporter();

    // Create timestamp
    const timestamp = new Date().toLocaleString('sv-SE', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });

    // HTML email template
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #14233b 0%, #c83b3b 100%); color: white; padding: 20px; border-radius: 8px 8px 0 0; }
          .header h2 { margin: 0; }
          .content { background-color: #f8fafc; padding: 20px; border-radius: 0 0 8px 8px; }
          .info-box { background-color: white; padding: 20px; border-radius: 8px; margin: 20px 0; border: 1px solid #e2e8f0; }
          .info-box h3 { margin-top: 0; color: #1e293b; }
          .info-row { margin: 10px 0; }
          .info-label { font-weight: bold; color: #64748b; }
          .message-box { background-color: white; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px; }
          .message-box h3 { margin-top: 0; color: #1e293b; }
          .message-text { white-space: pre-wrap; color: #334155; }
          .footer { margin-top: 30px; padding: 15px; background-color: #14233b; color: white; border-radius: 8px; text-align: center; }
          .footer p { margin: 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h2>Nytt meddelande från Utspring Atelier</h2>
          </div>
          
          <div class="content">
            <div class="info-box">
              <h3>Kontaktinformation</h3>
              <div class="info-row">
                <span class="info-label">Namn:</span> ${name}
              </div>
              <div class="info-row">
                <span class="info-label">E-post:</span> ${email}
              </div>
              ${phone ? `<div class="info-row"><span class="info-label">Telefon:</span> ${phone}</div>` : ''}
              <div class="info-row">
                <span class="info-label">Ämne:</span> ${subject}
              </div>
              <div class="info-row">
                <span class="info-label">Tid:</span> ${timestamp}
              </div>
            </div>
            
            <div class="message-box">
              <h3>Meddelande</h3>
              <p class="message-text">${message}</p>
            </div>
            
            <div class="footer">
              <p>Detta meddelande skickades från kontaktformuläret på Utspring Atelier</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    // Plain text version
    const textContent = `
Nytt meddelande från Utspring Atelier

KONTAKTINFORMATION:
Namn: ${name}
E-post: ${email}
${phone ? `Telefon: ${phone}` : ''}
Ämne: ${subject}
Tid: ${timestamp}

MEDDELANDE:
${message}

---
Detta meddelande skickades från kontaktformuläret på Utspring Atelier
    `;

    // Email options
    const mailOptions = {
      from: `"Utspring Atelier" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_RECIPIENT || process.env.EMAIL_USER, // Where to send the contact form
      replyTo: email, // Allow replying directly to the customer
      subject: `[Utspring Atelier] ${subject}`,
      text: textContent,
      html: htmlContent
    };

    // Send email
    await transporter.sendMail(mailOptions);

    console.log(`✅ Contact form email sent from ${email}`);

    res.status(200).json({
      success: true,
      message: 'Meddelandet har skickats framgångsrikt!'
    });

  } catch (error) {
    console.error('❌ Error sending contact form email:', error);
    
    res.status(500).json({
      error: 'Det uppstod ett fel vid sändning av meddelandet'
    });
  }
});

// GET /api/contact/test - Test endpoint
router.get('/contact/test', (req, res) => {
  res.json({
    message: 'Contact API fungerar!',
    timestamp: new Date().toISOString(),
    emailConfigured: !!(process.env.EMAIL_USER && process.env.EMAIL_PASS)
  });
});

export default router;
