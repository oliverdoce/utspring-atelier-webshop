import express from 'express';
import nodemailer from 'nodemailer';

const router = express.Router();

// Create email transporter using Gmail (same as contact form)
const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// POST /api/send-order-confirmation - Send order confirmation email
router.post('/send-order-confirmation', async (req, res) => {
  try {
    const { order } = req.body;

    // Validate required fields
    if (!order || !order.customerEmail || !order.orderId) {
      return res.status(400).json({ 
        error: 'Order data is incomplete' 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(order.customerEmail)) {
      return res.status(400).json({ 
        error: 'Invalid email address' 
      });
    }

    // Check if email credentials are configured
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.error('❌ Email credentials not configured');
      return res.status(500).json({ 
        error: 'Email configuration missing on server' 
      });
    }

    const transporter = createTransporter();

    // Format order date
    const orderDate = new Date(order.createdAt || order.orderDate || Date.now());
    const formattedDate = orderDate.toLocaleString('sv-SE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    // Format estimated delivery date
    const estimatedDelivery = order.estimatedDelivery 
      ? new Date(order.estimatedDelivery).toLocaleDateString('sv-SE', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        })
      : 'Inom 3-5 arbetsdagar';

    // Generate order items HTML
    const orderItemsHTML = order.items.map(item => `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #e2e8f0;">
          <strong>${item.name}</strong>
          ${item.variant ? `<br><span style="color: #64748b; font-size: 14px;">${item.variant}</span>` : ''}
        </td>
        <td style="padding: 12px; border-bottom: 1px solid #e2e8f0; text-align: center;">
          ${item.quantity}
        </td>
        <td style="padding: 12px; border-bottom: 1px solid #e2e8f0; text-align: right;">
          ${item.price} kr
        </td>
        <td style="padding: 12px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 600;">
          ${item.price * item.quantity} kr
        </td>
      </tr>
    `).join('');

    // HTML email template
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6; 
            color: #1e293b;
            margin: 0;
            padding: 0;
            background-color: #f8fafc;
          }
          .container { 
            max-width: 600px; 
            margin: 0 auto; 
            background-color: #ffffff;
          }
          .header { 
            background: linear-gradient(135deg, #14233b 0%, #c83b3b 100%); 
            color: white; 
            padding: 40px 20px; 
            text-align: center;
          }
          .header h1 { 
            margin: 0; 
            font-size: 28px;
            font-weight: 700;
          }
          .header p {
            margin: 10px 0 0 0;
            font-size: 16px;
            opacity: 0.95;
          }
          .content { 
            padding: 40px 20px;
          }
          .success-badge {
            background-color: #dcfce7;
            color: #166534;
            padding: 12px 20px;
            border-radius: 8px;
            text-align: center;
            margin-bottom: 30px;
            font-weight: 600;
          }
          .info-box { 
            background-color: #f8fafc; 
            padding: 20px; 
            border-radius: 8px; 
            margin: 20px 0; 
            border-left: 4px solid #14233b;
          }
          .info-box h3 { 
            margin-top: 0; 
            color: #0f172a;
            font-size: 18px;
          }
          .info-row { 
            margin: 10px 0;
            display: flex;
            justify-content: space-between;
          }
          .info-label { 
            font-weight: 600; 
            color: #64748b;
          }
          .info-value {
            color: #1e293b;
            text-align: right;
          }
          .order-table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
            background-color: white;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            overflow: hidden;
          }
          .order-table thead {
            background-color: #f8fafc;
          }
          .order-table th {
            padding: 12px;
            text-align: left;
            font-weight: 600;
            color: #475569;
            font-size: 14px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          .order-table th:last-child,
          .order-table td:last-child {
            text-align: right;
          }
          .totals-section {
            background-color: #f8fafc;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
          }
          .total-row {
            display: flex;
            justify-content: space-between;
            padding: 8px 0;
            font-size: 15px;
          }
          .total-row.final {
            border-top: 2px solid #cbd5e1;
            padding-top: 12px;
            margin-top: 8px;
            font-size: 20px;
            font-weight: 700;
            color: #14233b;
          }
          .address-box {
            background-color: white;
            border: 1px solid #e2e8f0;
            padding: 20px;
            border-radius: 8px;
            margin: 15px 0;
          }
          .address-box h4 {
            margin: 0 0 12px 0;
            color: #0f172a;
            font-size: 16px;
          }
          .address-box p {
            margin: 4px 0;
            color: #475569;
            line-height: 1.6;
          }
          .footer { 
            background-color: #0f172a;
            color: #e2e8f0;
            padding: 30px 20px; 
            text-align: center;
          }
          .footer p { 
            margin: 8px 0;
            font-size: 14px;
          }
          .footer a {
            color: #14233b;
            text-decoration: none;
          }
          .button {
            display: inline-block;
            background-color: #14233b;
            color: white;
            padding: 14px 28px;
            border-radius: 8px;
            text-decoration: none;
            font-weight: 600;
            margin: 20px 0;
          }
          .divider {
            height: 1px;
            background-color: #e2e8f0;
            margin: 30px 0;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <!-- Header -->
          <div class="header">
            <h1>🔥 Tack för din beställning!</h1>
            <p>Din beställning har mottagits och behandlas nu</p>
          </div>
          
          <div class="content">
            <!-- Success Message -->
            <div class="success-badge">
              ✅ Betalning genomförd - Beställning bekräftad
            </div>

            <!-- Order Information -->
            <div class="info-box">
              <h3>📋 Beställningsinformation</h3>
              <div class="info-row">
                <span class="info-label">Beställningsnummer:</span>
                <span class="info-value"><strong>#${order.orderId}</strong></span>
              </div>
              <div class="info-row">
                <span class="info-label">Beställningsdatum:</span>
                <span class="info-value">${formattedDate}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Betalningsstatus:</span>
                <span class="info-value" style="color: #16a34a; font-weight: 600;">Betald</span>
              </div>
              <div class="info-row">
                <span class="info-label">Beräknad leverans:</span>
                <span class="info-value">${estimatedDelivery}</span>
              </div>
            </div>

            <!-- Order Items -->
            <h3 style="margin-top: 30px;">📦 Beställda produkter</h3>
            <table class="order-table">
              <thead>
                <tr>
                  <th>Produkt</th>
                  <th style="text-align: center;">Antal</th>
                  <th style="text-align: right;">Pris</th>
                  <th style="text-align: right;">Totalt</th>
                </tr>
              </thead>
              <tbody>
                ${orderItemsHTML}
              </tbody>
            </table>

            <!-- Totals -->
            <div class="totals-section">
              <div class="total-row">
                <span>Delsumma:</span>
                <span>${order.subtotal} kr</span>
              </div>
              ${order.shipping > 0 ? `
              <div class="total-row">
                <span>Frakt:</span>
                <span>${order.shipping} kr</span>
              </div>
              ` : `
              <div class="total-row">
                <span>Frakt:</span>
                <span style="color: #16a34a; font-weight: 600;">Gratis</span>
              </div>
              `}
              ${order.tax > 0 ? `
              <div class="total-row">
                <span>Moms (25%):</span>
                <span>${order.tax} kr</span>
              </div>
              ` : ''}
              <div class="total-row final">
                <span>Totalt:</span>
                <span>${order.total} kr</span>
              </div>
            </div>

            <div class="divider"></div>

            <!-- Delivery Address -->
            <h3>🚚 Leveransadress</h3>
            <div class="address-box">
              <h4>${order.shippingAddress.name}</h4>
              <p>${order.shippingAddress.street}</p>
              <p>${order.shippingAddress.postalCode} ${order.shippingAddress.city}</p>
              <p>${order.shippingAddress.country || 'Sverige'}</p>
              ${order.shippingAddress.phone ? `<p>📞 ${order.shippingAddress.phone}</p>` : ''}
            </div>

            ${order.customerNotes ? `
            <div class="info-box" style="margin-top: 20px;">
              <h3>💬 Dina kommentarer</h3>
              <p style="margin: 10px 0; color: #475569;">${order.customerNotes}</p>
            </div>
            ` : ''}

            <div class="divider"></div>

            <!-- Call to Action -->
            <div style="text-align: center; margin: 30px 0;">
              <p style="font-size: 16px; color: #475569; margin-bottom: 20px;">
                Du kan följa din beställning genom att logga in på ditt konto
              </p>
              <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/login" class="button">
                Visa mina beställningar
              </a>
            </div>

            <!-- Help Section -->
            <div class="info-box" style="background-color: #fef3c7; border-left-color: #f59e0b;">
              <h3 style="color: #92400e;">💡 Behöver du hjälp?</h3>
              <p style="color: #78350f; margin: 10px 0;">
                Om du har några frågor om din beställning, tveka inte att kontakta oss:
              </p>
              <p style="color: #78350f; margin: 5px 0;">
                📧 E-post: <a href="mailto:hej@utspringatelier.se" style="color: #14233b;">hej@utspringatelier.se</a>
              </p>
            </div>
          </div>
          
          <!-- Footer -->
          <div class="footer">
            <p><strong>Tack för att du handlar hos Utspring Atelier! 🔥</strong></p>
            <p>Studentmössor och personliga detaljer från Utspring Atelier</p>
            <p style="margin-top: 20px; font-size: 12px; color: #94a3b8;">
              Detta är ett automatiskt genererat e-postmeddelande. Vänligen svara inte på detta meddelande.
            </p>
            <p style="font-size: 12px; color: #94a3b8;">
              <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/privacy">Integritetspolicy</a> | 
              <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/terms">Användarvillkor</a>
            </p>
          </div>
        </div>
      </body>
      </html>
    `;

    // Plain text version (fallback)
    const textContent = `
TACK FÖR DIN BESTÄLLNING!

Din beställning har mottagits och behandlas nu.

BESTÄLLNINGSINFORMATION:
Beställningsnummer: #${order.orderId}
Beställningsdatum: ${formattedDate}
Betalningsstatus: Betald
Beräknad leverans: ${estimatedDelivery}

BESTÄLLDA PRODUKTER:
${order.items.map(item => 
  `${item.name} - ${item.quantity} x ${item.price} kr = ${item.price * item.quantity} kr`
).join('\n')}

SAMMANFATTNING:
Delsumma: ${order.subtotal} kr
Frakt: ${order.shipping > 0 ? order.shipping + ' kr' : 'Gratis'}
${order.tax > 0 ? `Moms (25%): ${order.tax} kr\n` : ''}
TOTALT: ${order.total} kr

LEVERANSADRESS:
${order.shippingAddress.name}
${order.shippingAddress.street}
${order.shippingAddress.postalCode} ${order.shippingAddress.city}
${order.shippingAddress.country || 'Sverige'}
${order.shippingAddress.phone ? 'Telefon: ' + order.shippingAddress.phone : ''}

${order.customerNotes ? `DINA KOMMENTARER:\n${order.customerNotes}\n\n` : ''}

BEHÖVER DU HJÄLP?
E-post: hej@utspringatelier.se

Tack för att du handlar hos Utspring Atelier! 🔥

---
Detta är ett automatiskt genererat e-postmeddelande.
    `;

    // Email options
    const mailOptions = {
      from: `"Utspring Atelier" <${process.env.EMAIL_USER}>`,
      to: order.customerEmail,
      subject: `Orderbekräftelse #${order.orderId} - Utspring Atelier`,
      text: textContent,
      html: htmlContent
    };

    // Send email
    await transporter.sendMail(mailOptions);

    console.log(`✅ Order confirmation email sent to ${order.customerEmail} for order #${order.orderId}`);

    res.status(200).json({
      success: true,
      message: 'Order confirmation email sent successfully'
    });

  } catch (error) {
    console.error('❌ Error sending order confirmation email:', error);
    
    res.status(500).json({
      error: 'Failed to send order confirmation email',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

export default router;
