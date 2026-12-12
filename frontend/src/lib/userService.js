import { http } from './http.js';
import { ENDPOINTS } from './apiContract.js';

function unwrap(response) {
  const body = response.data;
  return body && Object.prototype.hasOwnProperty.call(body, 'data') ? body.data : body;
}

export async function getProfile() {
  return unwrap((await http.get(ENDPOINTS.profile)));
}

export async function updateProfile(values) {
  return unwrap((await http.put(ENDPOINTS.profile, values)));
}

export async function getDonor() {
  return unwrap((await http.get(ENDPOINTS.myDonor)));
}

export async function createDonor(values) {
  return unwrap((await http.post(ENDPOINTS.donor, values)));
}

export async function updateDonor(values) {
  return unwrap((await http.put(ENDPOINTS.myDonor, values)));
}

export async function updateAvailability(availabilityStatus) {
  return unwrap((await http.patch(ENDPOINTS.donorAvailability, { availabilityStatus })));
}

export async function createRequest(values) {
  return unwrap((await http.post(ENDPOINTS.requests, values)));
}

export async function getMyRequests() {
  return unwrap((await http.get(ENDPOINTS.myRequests)));
}

export async function getRequest(id) {
  return unwrap((await http.get(`${ENDPOINTS.requests}/${id}`)));
}

export async function updateRequest(id, values) {
  return unwrap((await http.put(`${ENDPOINTS.requests}/${id}`, values)));
}

export async function cancelRequest(id) {
  return unwrap((await http.patch(`${ENDPOINTS.requests}/${id}/cancel`)));
}

export async function cancelRequestWithReason(id, reason) {
  return unwrap((await http.patch(`${ENDPOINTS.requests}/${id}/cancel`, { reason })));
}

export async function confirmRequestFulfillment(id, fulfilled) {
  return unwrap((await http.patch(`${ENDPOINTS.requests}/${id}/fulfillment`, { fulfilled })));
}

export async function getDonorAssignments() {
  return unwrap((await http.get(ENDPOINTS.donorAssignments)));
}

export async function getDonations() {
  return unwrap((await http.get(ENDPOINTS.donations)));
}

export async function respondToAssignment(id, payload) {
  return unwrap((await http.patch(`/assignments/${id}/donor-response`, payload)));
}

export async function respondAsRequester(id, payload) {
  return unwrap((await http.patch(`/assignments/${id}/requester-response`, payload)));
}

export async function reportDonorNoShow(id, reason) {
  return unwrap((await http.patch(`/assignments/${id}/report-no-show`, { reason })));
}

export async function confirmDonation(id, payload) {
  return unwrap((await http.post(`/assignments/${id}/donation-confirmation`, payload)));
}

export async function requestDonationCorrection(id, payload) {
  return unwrap((await http.post(`/assignments/donations/${id}/correction`, payload)));
}

export async function getNotifications() {
  return unwrap((await http.get(ENDPOINTS.notifications)));
}

export async function markNotificationRead(id) {
  return unwrap((await http.patch(`${ENDPOINTS.notifications}/${id}/read`)));
}
