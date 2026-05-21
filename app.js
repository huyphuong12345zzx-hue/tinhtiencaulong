const DEFAULT_MEMBERS = [
  { name: "Chu Quốc Khánh", tag: "Cố định", gender: "Nam" },
  { name: "Pham Viet Huy", tag: "Cố định", gender: "Nam" },
  { name: "Nguyễn Dung", tag: "Cố định", gender: "Nữ" },
  { name: "My Dung", tag: "Thường", gender: "Nữ" },
  { name: "Huy Nguyễn", tag: "Thường", gender: "Nam" },
  { name: "Trần Đức Huy", tag: "Thường", gender: "Nam" },
  { name: "Nguyễn Nam Khánh", tag: "Thường", gender: "Nam" },
  { name: "Ngọc Phương Linh", tag: "Thường", gender: "Nữ" },
  { name: "Ngô Khánh Linh", tag: "Thường", gender: "Nữ" },
  { name: "Đỗ Thanh Trường", tag: "Thường", gender: "Nam" },
  { name: "Nguyễn Ngọc Minh", tag: "Thường", gender: "Nam" },
  { name: "Nguyễn Trung Kiên", tag: "Thường", gender: "Nam" },
  { name: "Trần Vinh", tag: "Thường", gender: "Nam" },
  { name: "Trương Hà Vy", tag: "Thường", gender: "Nữ" }
];

const COURT_FEE = {
  thu3: 400000,
  thu6: 200000
};

const SHUTTLE_TUBE_PRICE = 305000;
const SHUTTLE_PER_TUBE = 12;

let currentData = null;
let memberRegistry = [];

const attendanceTextEl = document.getElementById("attendanceText");
const playDateEl = document.getElementById("playDate");
const dayTypeEl = document.getElementById("dayType");
const customCourtFeeEl = document.getElementById("customCourtFee");
const shuttleCountEl = document.getElementById("shuttleCount");
const guestMaleEl = document.getElementById("guestMale");
const guestFemaleEl = document.getElementById("guestFemale");
const sheetApiUrlEl = document.getElementById("sheetApiUrl");
const dayHintEl = document.getElementById("dayHint");
const resultPreviewEl = document.getElementById("resultPreview");
const calculateBtnEl = document.getElementById("calculateBtn");
const sheetBtnEl = document.getElementById("sheetBtn");
const errorEl = document.getElementById("error");
const memberCardsEl = document.getElementById("memberCards");
const previewCardEl = document.getElementById("previewCard");
const memberFormEl = document.getElementById("memberForm");
const memberNameEl = document.getElementById("memberName");
const memberGenderEl = document.getElementById("memberGender");
const memberTagEl = document.getElementById("memberTag");
const memberRegistryListEl = document.getElementById("memberRegistryList");

playDateEl.valueAsDate = new Date();
loadSavedSheetUrl();
memberRegistry = loadMemberRegistry();
renderMemberRegistry();
updateDayTypeFromDate();
toggleCustomCourtFee();
renderMemberCards([]);

playDateEl.addEventListener("change", updateDayTypeFromDate);
dayTypeEl.addEventListener("change", handleDayTypeChange);
calculateBtnEl.addEventListener("click", handleCalculate);
sheetBtnEl.addEventListener("click", handleSaveToSheet);
sheetApiUrlEl.addEventListener("input", handleSheetUrlInput);
memberFormEl.addEventListener("submit", handleAddMember);
memberRegistryListEl.addEventListener("click", handleDeleteMember);

function loadSavedSheetUrl() {
  const savedUrl = localStorage.getItem("sheetApiUrl") || "";
  sheetApiUrlEl.value = savedUrl;
}

function handleSheetUrlInput() {
  const url = sheetApiUrlEl.value.trim();
  localStorage.setItem("sheetApiUrl", url);
  if (!currentData) {
    sheetBtnEl.disabled = true;
    return;
  }
  sheetBtnEl.disabled = !url;
}

function loadMemberRegistry() {
  const raw = localStorage.getItem("memberRegistry");
  if (!raw) {
    localStorage.setItem("memberRegistry", JSON.stringify(DEFAULT_MEMBERS));
    return [...DEFAULT_MEMBERS];
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem("memberRegistry", JSON.stringify(DEFAULT_MEMBERS));
      return [...DEFAULT_MEMBERS];
    }
    const normalized = parsed
      .map((item) => ({
        name: String(item.name || "").trim(),
        gender: item.gender === "Nữ" ? "Nữ" : "Nam",
        tag: ["Cố định", "Thường", "Vãng lai"].includes(item.tag) ? item.tag : "Thường"
      }))
      .filter((item) => item.name);

    if (normalized.length === 0) {
      localStorage.setItem("memberRegistry", JSON.stringify(DEFAULT_MEMBERS));
      return [...DEFAULT_MEMBERS];
    }

    localStorage.setItem("memberRegistry", JSON.stringify(normalized));
    return normalized;
  } catch (error) {
    localStorage.setItem("memberRegistry", JSON.stringify(DEFAULT_MEMBERS));
    return [...DEFAULT_MEMBERS];
  }
}

function saveMemberRegistry() {
  localStorage.setItem("memberRegistry", JSON.stringify(memberRegistry));
}

function renderMemberRegistry() {
  const html = memberRegistry
    .map((member, index) => `
      <div class="member-row">
        <div>
          <div><strong>${escapeHtml(member.name)}</strong></div>
          <div class="member-meta">
            <span>${member.gender}</span>
            <span class="member-tag">${member.tag}</span>
          </div>
        </div>
        <button type="button" class="delete-btn" data-index="${index}">Xóa</button>
      </div>
    `)
    .join("");
  memberRegistryListEl.innerHTML = html;
}

function handleAddMember(event) {
  event.preventDefault();
  errorEl.textContent = "";

  const name = memberNameEl.value.trim();
  const gender = memberGenderEl.value;
  const tag = memberTagEl.value;

  if (!name) {
    errorEl.textContent = "Vui lòng nhập tên thành viên.";
    shakeElement(memberNameEl);
    return;
  }

  const exists = memberRegistry.some((member) => member.name.toLowerCase() === name.toLowerCase());
  if (exists) {
    errorEl.textContent = "Tên thành viên đã tồn tại trong danh sách.";
    shakeElement(memberNameEl);
    return;
  }

  memberRegistry.push({ name, gender, tag });
  saveMemberRegistry();
  renderMemberRegistry();
  memberNameEl.value = "";
  memberGenderEl.value = "Nam";
  memberTagEl.value = "Thường";
}

function handleDeleteMember(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  if (!target.classList.contains("delete-btn")) {
    return;
  }

  const index = Number(target.dataset.index);
  if (!Number.isInteger(index) || index < 0 || index >= memberRegistry.length) {
    return;
  }

  memberRegistry.splice(index, 1);
  saveMemberRegistry();
  renderMemberRegistry();
}

function setButtonLoading(isLoading) {
  if (isLoading) {
    calculateBtnEl.classList.add("loading-active");
  } else {
    calculateBtnEl.classList.remove("loading-active");
  }
}

function showResultCards() {
  previewCardEl.classList.add("show");
}

function shakeElement(el) {
  el.classList.add("shake");
  setTimeout(() => el.classList.remove("shake"), 260);
}

function renderMemberCards(attendees) {
  const html = attendees
    .map((member) => {
      const genderClass = member.gender === "Nam" ? "male" : "female";
      const guestClass = member.tag === "Vãng lai" ? "guest" : "";
      return `<div class="member-card ${genderClass} ${guestClass}">${escapeHtml(member.name)} <small>(${member.tag})</small></div>`;
    })
    .join("");

  memberCardsEl.innerHTML = html;
}

function buildParticipantLine(internalMale, internalFemale, taggedGuestMale, taggedGuestFemale, guestMale, guestFemale) {
  const maleParts = [`${internalMale} Nam nội bộ`];
  const femaleParts = [`${internalFemale} Nữ nội bộ`];

  if (taggedGuestMale > 0) {
    maleParts.push(`${taggedGuestMale} Nam vãng lai (danh sách đội)`);
  }

  if (taggedGuestFemale > 0) {
    femaleParts.push(`${taggedGuestFemale} Nữ vãng lai (danh sách đội)`);
  }

  if (guestMale > 0) {
    maleParts.push(`${guestMale} Nam vãng lai (ngoài danh sách)`);
  }

  if (guestFemale > 0) {
    femaleParts.push(`${guestFemale} Nữ vãng lai (ngoài danh sách)`);
  }

  return `${maleParts.join(" + ")} | ${femaleParts.join(" + ")}`;
}

function handleDayTypeChange() {
  toggleCustomCourtFee();
  const expected = getExpectedDayType(playDateEl.value);
  if (!expected) {
    dayHintEl.textContent = "";
    return;
  }
  if (dayTypeEl.value === "custom") {
    dayHintEl.textContent = "Bạn đang dùng buổi phát sinh, tiền sân lấy theo số nhập tay.";
    return;
  }
  if (dayTypeEl.value !== expected) {
    dayHintEl.textContent = `Cảnh báo: ngày đã chọn là ${dayLabel(expected)} nhưng bạn đang để ${dayLabel(dayTypeEl.value)}.`;
    return;
  }
  dayHintEl.textContent = `Ngày đã khớp với ${dayLabel(expected)}.`;
}

function updateDayTypeFromDate() {
  const expected = getExpectedDayType(playDateEl.value);
  if (!expected) {
    dayHintEl.textContent = "";
    return;
  }
  dayTypeEl.value = expected;
  toggleCustomCourtFee();
  dayHintEl.textContent = `Đã tự động chọn ${dayLabel(expected)} theo ngày bạn nhập.`;
}

function getExpectedDayType(dateValue) {
  if (!dateValue) {
    return "";
  }
  const date = new Date(`${dateValue}T00:00:00`);
  const day = date.getDay();
  if (day === 2) {
    return "thu3";
  }
  if (day === 5) {
    return "thu6";
  }
  return "custom";
}

function toggleCustomCourtFee() {
  const isCustom = dayTypeEl.value === "custom";
  customCourtFeeEl.style.display = isCustom ? "block" : "none";
}

async function handleCalculate() {
  setButtonLoading(true);
  errorEl.textContent = "";
  resultPreviewEl.innerHTML = "";
  sheetBtnEl.disabled = true;

  const rawText = attendanceTextEl.value || "";
  const shuttleCount = Number(shuttleCountEl.value);
  const playDate = playDateEl.value;
  const dayType = dayTypeEl.value;
  const guestMale = Number(guestMaleEl.value || 0);
  const guestFemale = Number(guestFemaleEl.value || 0);

  if (!rawText.trim()) {
    errorEl.textContent = "Vui lòng dán nội dung điểm danh.";
    shakeElement(attendanceTextEl);
    setButtonLoading(false);
    return;
  }

  if (!playDate) {
    errorEl.textContent = "Vui lòng chọn ngày đánh.";
    shakeElement(playDateEl);
    setButtonLoading(false);
    return;
  }

  if (!Number.isFinite(shuttleCount) || shuttleCount < 0) {
    errorEl.textContent = "Số quả cầu không hợp lệ.";
    shakeElement(shuttleCountEl);
    setButtonLoading(false);
    return;
  }

  if (!Number.isFinite(guestMale) || guestMale < 0 || !Number.isFinite(guestFemale) || guestFemale < 0) {
    errorEl.textContent = "Số lượng khách vãng lai không hợp lệ.";
    shakeElement(guestMaleEl);
    shakeElement(guestFemaleEl);
    setButtonLoading(false);
    return;
  }

  const expected = getExpectedDayType(playDate);
  if (expected && expected !== "custom" && dayType !== expected) {
    errorEl.textContent = `Ngày ${formatDate(playDate)} là ${dayLabel(expected)}. Hệ thống không cho tính sai ngày.`;
    shakeElement(dayTypeEl);
    setButtonLoading(false);
    return;
  }

  const attendanceMap = buildAttendanceMap(rawText);
  const attendees = memberRegistry.filter((member) => attendanceMap.get(member.name));

  if (attendees.length === 0) {
    errorEl.textContent = "Không tìm thấy ai tham gia. Vui lòng kiểm tra nội dung đầu vào.";
    shakeElement(attendanceTextEl);
    setButtonLoading(false);
    return;
  }

  const courtFee = getCourtFee(dayType);
  if (courtFee === null) {
    errorEl.textContent = "Tiền sân phát sinh không hợp lệ.";
    shakeElement(customCourtFeeEl);
    setButtonLoading(false);
    return;
  }

  const waterFee = attendanceMap.get("Pham Viet Huy") ? 30000 : 0;
  const shuttleFee = (SHUTTLE_TUBE_PRICE / SHUTTLE_PER_TUBE) * shuttleCount;
  const totalExpense = courtFee + waterFee + shuttleFee;

  const internalAttendees = attendees.filter((m) => m.tag !== "Vãng lai");
  const taggedGuestAttendees = attendees.filter((m) => m.tag === "Vãng lai");

  const internalMale = internalAttendees.filter((m) => m.gender === "Nam").length;
  const internalFemale = internalAttendees.filter((m) => m.gender === "Nữ").length;
  const taggedGuestMale = taggedGuestAttendees.filter((m) => m.gender === "Nam").length;
  const taggedGuestFemale = taggedGuestAttendees.filter((m) => m.gender === "Nữ").length;

  const totalMaleForShare = internalMale + taggedGuestMale + guestMale;
  const totalFemaleForShare = internalFemale + taggedGuestFemale + guestFemale;

  const ratioTotal = totalMaleForShare * 10 + totalFemaleForShare * 7;
  const perMale = ratioTotal > 0 ? roundUpToThousand((totalExpense / ratioTotal) * 10) : 0;
  const perFemale = ratioTotal > 0 ? roundUpToThousand((totalExpense / ratioTotal) * 7) : 0;

  const participantLine = buildParticipantLine(
    internalMale,
    internalFemale,
    taggedGuestMale,
    taggedGuestFemale,
    guestMale,
    guestFemale
  );

  resultPreviewEl.innerHTML = buildPreviewHtml({
    playDate,
    dayType,
    courtFee,
    shuttleFee,
    waterFee,
    totalExpense,
    malePay: perMale,
    femalePay: perFemale,
    participantLine,
    totalMaleForShare,
    totalFemaleForShare
  });

  renderMemberCards(attendees);
  showResultCards();

  const chiTietTien = {};
  internalAttendees.forEach((member) => {
    chiTietTien[member.name] = member.gender === "Nam" ? perMale : perFemale;
  });

  currentData = {
    ngayTap: `${formatDate(playDate)} (${dayType === "custom" ? "Phát sinh" : dayLabel(dayType)})`,
    tongChiPhi: Math.round(totalExpense),
    chiTiet: JSON.stringify(chiTietTien)
  };

  sheetBtnEl.disabled = !sheetApiUrlEl.value.trim();

  await new Promise((resolve) => setTimeout(resolve, 220));
  setButtonLoading(false);
}

function buildAttendanceMap(rawText) {
  const participantSection = extractSection(rawText, /Hiện tại có[^\n]*người tham gia/iu, [/Có[^\n]*người không tham gia/iu]);
  const absenceSection = extractSection(rawText, /Có[^\n]*người không tham gia/iu, [/Tổng kết/iu]);

  const map = new Map();

  memberRegistry.forEach((member) => {
    map.set(member.name, member.tag === "Cố định");
  });

  memberRegistry.forEach((member) => {
    if (member.tag !== "Cố định" && containsNameExact(participantSection, member.name)) {
      map.set(member.name, true);
    }
  });

  memberRegistry.forEach((member) => {
    if (containsNameExact(absenceSection, member.name)) {
      map.set(member.name, false);
    }
  });

  return map;
}

function containsNameExact(section, name) {
  if (!section) {
    return false;
  }
  return section.split(/\r?\n/).some((line) => line.includes(name));
}

function extractSection(text, startRegex, endRegexList) {
  const startMatch = text.match(startRegex);
  if (!startMatch || typeof startMatch.index !== "number") {
    return "";
  }

  const sectionStart = startMatch.index + startMatch[0].length;
  const tail = text.slice(sectionStart);

  let endAt = tail.length;
  endRegexList.forEach((regex) => {
    const endMatch = tail.match(regex);
    if (endMatch && typeof endMatch.index === "number") {
      endAt = Math.min(endAt, endMatch.index);
    }
  });

  return tail.slice(0, endAt);
}

function getCourtFee(dayType) {
  if (dayType === "custom") {
    const customFee = Number(customCourtFeeEl.value);
    if (!Number.isFinite(customFee) || customFee <= 0) {
      return null;
    }
    return customFee;
  }
  return COURT_FEE[dayType] ?? null;
}

function roundUpToThousand(value) {
  return Math.ceil(value / 1000) * 1000;
}

function formatCurrency(value) {
  return Math.round(value).toLocaleString("vi-VN") + " VNĐ";
}

function formatDate(dateValue) {
  const [year, month, day] = dateValue.split("-");
  return `${day}/${month}/${year}`;
}

function dayLabel(dayValue) {
  if (dayValue === "thu3") {
    return "Thứ 3";
  }
  if (dayValue === "thu6") {
    return "Thứ 6";
  }
  return "Phát sinh";
}

function buildPreviewHtml(data) {
  return `
    <div class="summary-row">
      <div class="summary-label">Ngày đánh</div>
      <div class="summary-value">${formatDate(data.playDate)} (${dayLabel(data.dayType)})</div>
    </div>
    <div class="summary-row">
      <div class="summary-label">Tiền sân</div>
      <div class="summary-value">${formatCurrency(data.courtFee)}</div>
    </div>
    <div class="summary-row">
      <div class="summary-label">Tiền nước</div>
      <div class="summary-value">${formatCurrency(data.waterFee)}</div>
    </div>
    <div class="summary-row">
      <div class="summary-label">Tiền cầu</div>
      <div class="summary-value">${formatCurrency(data.shuttleFee)}</div>
    </div>
    <div class="summary-row">
      <div class="summary-label">Tổng chi phí</div>
      <div class="summary-value">${formatCurrency(data.totalExpense)}</div>
    </div>
    <div class="summary-row">
      <div class="summary-label">Nam đóng</div>
      <div class="summary-value">${formatCurrency(data.malePay)}</div>
    </div>
    <div class="summary-row">
      <div class="summary-label">Nữ đóng</div>
      <div class="summary-value">${formatCurrency(data.femalePay)}</div>
    </div>
    <div class="summary-note">
      <div><strong>Thành phần:</strong> ${escapeHtml(data.participantLine)}</div>
      <div><strong>Tổng phần chia:</strong> (${data.totalMaleForShare} x 10) + (${data.totalFemaleForShare} x 7)</div>
    </div>
  `;
}

async function handleSaveToSheet() {
  errorEl.textContent = "";
  if (!currentData) {
    errorEl.textContent = "Chưa có dữ liệu để lưu.";
    return;
  }

  const apiUrl = sheetApiUrlEl.value.trim();
  if (!apiUrl) {
    errorEl.textContent = "Vui lòng nhập Google Apps Script URL.";
    return;
  }

  sheetBtnEl.disabled = true;
  const oldText = sheetBtnEl.textContent;
  sheetBtnEl.textContent = "Đang lưu...";

  try {
    await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(currentData)
    });
    sheetBtnEl.textContent = "Đã lưu";
  } catch (error) {
    errorEl.textContent = "Lưu sheet thất bại. Kiểm tra lại URL Apps Script.";
    sheetBtnEl.textContent = oldText;
    sheetBtnEl.disabled = false;
    return;
  }

  setTimeout(() => {
    sheetBtnEl.textContent = oldText;
    sheetBtnEl.disabled = false;
  }, 1500);
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
