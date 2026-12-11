import PDFDocument from 'pdfkit';

const formatINR = (amount) =>
  `INR ${Number(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const streamQuotationPDF = (res, quotation, company) => {
  const doc = new PDFDocument({ margin: 48, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="GIFTORA-${quotation.quotationNumber}.pdf"`
  );
  doc.pipe(res);

  // Header band
  doc.rect(0, 0, doc.page.width, 96).fill('#3B241A');
  doc
    .fillColor('#F8F1E5')
    .font('Helvetica-Bold')
    .fontSize(22)
    .text('GIFTORA AI', 48, 28)
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#E9DCC8')
    .text('THOUGHTFUL GIFTING. INTELLIGENT CHOICES. SUSTAINABLE FUTURE.', 48, 56);

  doc
    .fillColor('#B9975B')
    .font('Helvetica-Bold')
    .fontSize(14)
    .text('OFFICIAL QUOTATION', 360, 32, { align: 'right', width: 186 })
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#F8F1E5')
    .text(`No: ${quotation.quotationNumber}`, 360, 52, { align: 'right', width: 186 })
    .text(`Date: ${new Date(quotation.createdAt).toLocaleDateString('en-IN')}`, 360, 66, {
      align: 'right',
      width: 186,
    });

  doc.moveDown(3);
  doc.fillColor('#30241E');

  const topY = 122;
  doc.font('Helvetica-Bold').fontSize(10).text('PREPARED FOR:', 48, topY);
  doc
    .font('Helvetica')
    .fontSize(10)
    .text(company?.companyName || 'Corporate Client', 48, topY + 16)
    .text(`Email: ${company?.email || 'N/A'}`, 48, topY + 30)
    .text(`GSTIN: ${company?.gstNumber || 'Not Provided'}`, 48, topY + 44);

  doc.font('Helvetica-Bold').fontSize(10).text('QUOTATION SUMMARY:', 330, topY);
  doc
    .font('Helvetica')
    .fontSize(10)
    .text(`Occasion: ${quotation.occasion}`, 330, topY + 16)
    .text(`Valid Until: ${new Date(quotation.validityDate).toLocaleDateString('en-IN')}`, 330, topY + 30)
    .text(`Status: ${quotation.status}`, 330, topY + 44);

  // Table header
  let y = 205;
  doc.rect(48, y, 498, 24).fill('#E9DCC8');
  doc
    .fillColor('#3B241A')
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('PRODUCT / ITEM', 56, y + 7)
    .text('QTY', 300, y + 7, { width: 50, align: 'right' })
    .text('UNIT PRICE', 365, y + 7, { width: 80, align: 'right' })
    .text('LINE TOTAL', 455, y + 7, { width: 82, align: 'right' });

  y += 30;
  doc.font('Helvetica').fontSize(9).fillColor('#30241E');

  for (const item of quotation.products) {
    if (y > 680) {
      doc.addPage();
      y = 60;
    }
    doc
      .text(item.name, 56, y, { width: 235 })
      .text(String(item.quantity), 300, y, { width: 50, align: 'right' })
      .text(formatINR(item.unitPrice), 365, y, { width: 80, align: 'right' })
      .text(formatINR(item.lineTotal), 455, y, { width: 82, align: 'right' });
    y += 24;
    doc.moveTo(48, y - 6).lineTo(546, y - 6).strokeColor('#E9DCC8').lineWidth(0.7).stroke();
  }

  // Totals block
  y += 14;
  const totalsX = 320;
  const rows = [
    ['Subtotal', formatINR(quotation.subtotal)],
    [`Bulk Discount (${quotation.discountPercent || 0}%)`, `- ${formatINR(quotation.discount)}`],
    [`GST (${quotation.gstRate || 18}%)`, formatINR(quotation.gstAmount)],
    ['Estimated Logistics & Shipping', formatINR(quotation.shippingCost)],
  ];

  rows.forEach(([label, val]) => {
    doc.font('Helvetica').fontSize(9).fillColor('#81776D').text(label, totalsX, y, { width: 130 });
    doc.font('Helvetica-Bold').fillColor('#30241E').text(val, 450, y, { width: 92, align: 'right' });
    y += 18;
  });

  doc.rect(totalsX - 8, y + 4, 234, 28).fill('#3B241A');
  doc
    .fillColor('#F8F1E5')
    .font('Helvetica-Bold')
    .fontSize(11)
    .text('GRAND TOTAL', totalsX, y + 12)
    .fillColor('#B9975B')
    .text(formatINR(quotation.grandTotal), 440, y + 12, { width: 100, align: 'right' });

  y += 52;
  doc
    .fillColor('#3B241A')
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('TERMS & CONDITIONS', 48, y);
  doc
    .font('Helvetica')
    .fontSize(8.5)
    .fillColor('#81776D')
    .text(quotation.termsAndConditions || '', 48, y + 14, { width: 498 });

  doc.end();
};

export const streamInvoicePDF = (res, payment, order, company) => {
  const doc = new PDFDocument({ margin: 48, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="INVOICE-${payment.invoiceNumber}.pdf"`
  );
  doc.pipe(res);

  doc.rect(0, 0, doc.page.width, 90).fill('#3B241A');
  doc.fillColor('#F8F1E5').font('Helvetica-Bold').fontSize(20).text('GIFTORA AI — TAX INVOICE', 48, 30);
  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#E9DCC8')
    .text(`Invoice No: ${payment.invoiceNumber}  |  Order: ${order?.orderNumber || 'N/A'}`, 48, 58);

  let y = 118;
  doc
    .fillColor('#30241E')
    .font('Helvetica-Bold')
    .fontSize(10)
    .text(`Billed To: ${company?.companyName || 'Corporate Client'}`, 48, y);
  doc
    .font('Helvetica')
    .fontSize(9.5)
    .text(`GSTIN: ${company?.gstNumber || 'N/A'}`, 48, y + 16)
    .text(`Payment Ref: ${payment.paymentReference} (${payment.method})`, 48, y + 32)
    .text(`Status: ${payment.status}  |  Mode: ${payment.mode}`, 48, y + 48);

  y += 84;
  doc.rect(48, y, 498, 22).fill('#E9DCC8');
  doc
    .fillColor('#3B241A')
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('ITEM', 56, y + 6)
    .text('QTY', 330, y + 6, { width: 50, align: 'right' })
    .text('TOTAL', 450, y + 6, { width: 88, align: 'right' });

  y += 28;
  doc.font('Helvetica').fontSize(9).fillColor('#30241E');
  for (const item of order?.items || []) {
    doc
      .text(item.name, 56, y, { width: 260 })
      .text(String(item.quantity), 330, y, { width: 50, align: 'right' })
      .text(formatINR(item.lineTotal), 450, y, { width: 88, align: 'right' });
    y += 20;
  }

  y += 18;
  doc
    .font('Helvetica-Bold')
    .fontSize(11)
    .fillColor('#3B241A')
    .text(`Total Amount (incl. GST & Logistics): ${formatINR(payment.amount)}`, 48, y);

  doc.end();
};
