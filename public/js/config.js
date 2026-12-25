/* Site settings — edit these values, no other file needs to change.
   date:          Katb Kitab date, YYYY-MM-DD (local time, Beirut)
   time:          start time, 24h HH:MM (drives the countdown and the live "now" marker in the schedule)
   whatsapp:      number that receives RSVPs, with country code, digits only (e.g. "9613123456")
   whishName:     Whish Money account holder shown on the gift page
   whishNumber:   Whish Money number shown on the gift page (copy button)
   rsvpEndpoint:  optional URL of the RSVP API; when set, replies are POSTed there instead of WhatsApp */
window.SITE_CONFIG = {
  date: "2027-07-10",
  time: "19:00",
  whatsapp: "",
  whishName: "",
  whishNumber: "+96176730013",
  rsvpEndpoint: "/api/rsvp",
};
