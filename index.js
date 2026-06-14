const http = require('http');
const https = require('https');
const url = require('url');

const GOOGLE_REVIEW_LINK = 'https://g.page/r/CV5vfMCyIIkpEBM/review';
const SURVEY_LINK = 'https://forms.gle/j3hZQ9y3ED9yDHYV7';
const TWILIO_SID = process.env.TWILIO_SID;
const TWILIO_TOKEN = process.env.TWILIO_TOKEN;
const TWILIO_FROM = process.env.TWILIO_FROM || '+17402793711';

function sendSMS(to, body) {
  const params = new URLSearchParams({ To: to, From: TWILIO_FROM, Body: body });
  const data = params.toString();
  const options = {
    hostname: 'api.twilio.com',
    path: `/2010-04-01/Accounts/${TWILIO_SID}/Messages.json`,
    method: 'POST',
    headers: {
      'Authorization': 'Basic ' + Buffer.from(TWILIO_SID + ':' + TWILIO_TOKEN).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded',
      'Content-Length': Buffer.byteLength(data)
    }
  };
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body }));
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Hocking Hills Adventures SMS Server is running!');
    return;
  }

  if (req.method === 'POST' && req.url === '/sms') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      const params = new URLSearchParams(body);
      const from = params.get('From');
      const msgBody = (params.get('Body') || '').trim();
      const score = parseInt(msgBody);

      console.log(`Received reply from ${from}: "${msgBody}"`);

      let replyText = '';
      if (score === 5) {
        replyText = `Thank you so much! We're thrilled you had a 5-star experience! Would you mind sharing it on Google? It means the world to us! 😊 ${GOOGLE_REVIEW_LINK}`;
      } else if (score >= 1 && score <= 4) {
        replyText = `Thank you for your honest feedback! We're sorry your experience wasn't perfect. We'd love to know how we can improve: ${SURVEY_LINK}`;
      } else {
        replyText = `Thanks for your reply! To rate your experience please reply with a number from 1-5.`;
      }

      try {
        await sendSMS(from, replyText);
        console.log(`Sent reply to ${from}`);
      } catch (e) {
        console.error('Error sending reply:', e);
      }

      res.writeHead(200, { 'Content-Type': 'text/xml' });
      res.end('<Response></Response>');
    });
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
