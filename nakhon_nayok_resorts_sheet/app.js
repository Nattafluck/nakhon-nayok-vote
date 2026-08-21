// Local Storage & Admin Keys
const VOTERS_KEY = 'nakhon_nayok_voters_list';
const USER_NAME_KEY = 'nakhon_nayok_current_voter_name';
const DEVICE_ID_KEY = 'nakhon_nayok_device_id';
const ADMIN_STATE_KEY = 'nakhon_nayok_is_admin_logged';
const ADMIN_PASSWORD = 'admin123';

let currentTab = 'resorts';
let currentView = 'sheet';
let currentFilter = 'all';
let searchQuery = '';
let groupSize = 20;
let sortField = 'priceHoliday';
let sortDirection = 'asc';

let voterRecords = JSON.parse(localStorage.getItem(VOTERS_KEY)) || [];
let currentVoterName = localStorage.getItem(USER_NAME_KEY) || '';
let isAdmin = localStorage.getItem(ADMIN_STATE_KEY) === 'true';

let voterDeviceId = localStorage.getItem(DEVICE_ID_KEY);
if (!voterDeviceId) {
  voterDeviceId = 'dev_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now();
  localStorage.setItem(DEVICE_ID_KEY, voterDeviceId);
}

document.addEventListener('DOMContentLoaded', () => {
  const nameInput = document.getElementById('voterNameInput');
  if (nameInput) {
    nameInput.value = currentVoterName;
    nameInput.addEventListener('input', (e) => {
      currentVoterName = e.target.value.trim();
      localStorage.setItem(USER_NAME_KEY, currentVoterName);
      updateUserVoteBadge();
      renderContent();
    });
  }

  updateAdminButtonUI();
  initVoteSync();

  updateUserVoteBadge();
  renderLeaderboard();
  renderContent();
  renderHistoryTable();
  setupEventListeners();
});

function initVoteSync() {
  if (typeof db !== 'undefined' && db) {
    db.ref('votes').on('value', (snapshot) => {
      const val = snapshot.val();
      if (val) {
        voterRecords = Object.values(val);
      } else {
        voterRecords = [];
      }
      localStorage.setItem(VOTERS_KEY, JSON.stringify(voterRecords));
      updateUserVoteBadge();
      renderLeaderboard();
      renderContent();
      if (currentTab === 'history') renderHistoryTable();
    });
  } else {
    syncVotesWithServer();
    setInterval(syncVotesWithServer, 3000);
  }
}

function updateAdminButtonUI() {
  const adminBtn = document.getElementById('adminLoginBtn');
  if (!adminBtn) return;

  if (isAdmin) {
    adminBtn.innerHTML = '<i class="fas fa-crown" style="color: #f59e0b;"></i> Admin (ออกจากระบบ)';
    adminBtn.classList.add('logged-in');
    adminBtn.onclick = handleAdminLogout;
  } else {
    adminBtn.innerHTML = '<i class="fas fa-user-shield"></i> เข้าสู่ระบบ Admin';
    adminBtn.classList.remove('logged-in');
    adminBtn.onclick = openAdminModal;
  }
}

function openAdminModal() {
  document.getElementById('adminLoginError').style.display = 'none';
  document.getElementById('adminPasswordInput').value = '';
  document.getElementById('adminModal').classList.add('active');
}

function closeAdminModal() {
  document.getElementById('adminModal').classList.remove('active');
}

function handleAdminLogin(e) {
  e.preventDefault();
  const password = document.getElementById('adminPasswordInput').value;
  if (password === ADMIN_PASSWORD) {
    isAdmin = true;
    localStorage.setItem(ADMIN_STATE_KEY, 'true');
    updateAdminButtonUI();
    closeAdminModal();
    alert('เข้าสู่ระบบ Admin สำเร็จ! คุณสามารถจัดการรีเซ็ตผลโหวตได้แล้ว');
  } else {
    document.getElementById('adminLoginError').style.display = 'block';
  }
}

function handleAdminLogout() {
  if (confirm('คุณต้องการออกจากระบบ Admin ใช่หรือไม่?')) {
    isAdmin = false;
    localStorage.removeItem(ADMIN_STATE_KEY);
    updateAdminButtonUI();
  }
}

function syncVotesWithServer() {
  fetch('/api/votes')
    .then(res => res.json())
    .then(data => {
      if (Array.isArray(data)) {
        voterRecords = data;
        localStorage.setItem(VOTERS_KEY, JSON.stringify(voterRecords));
        updateUserVoteBadge();
        renderLeaderboard();
        renderContent();
        if (currentTab === 'history') renderHistoryTable();
      }
    })
    .catch(() => {});
}

function setupEventListeners() {
  document.getElementById('tabBtnResorts').addEventListener('click', () => {
    currentTab = 'resorts';
    document.getElementById('tabBtnResorts').classList.add('active');
    document.getElementById('tabBtnHistory').classList.remove('active');
    document.getElementById('resortsSection').style.display = 'block';
    document.getElementById('historySection').style.display = 'none';
  });

  document.getElementById('tabBtnHistory').addEventListener('click', () => {
    currentTab = 'history';
    document.getElementById('tabBtnHistory').classList.add('active');
    document.getElementById('tabBtnResorts').classList.remove('active');
    document.getElementById('resortsSection').style.display = 'none';
    document.getElementById('historySection').style.display = 'block';
    renderHistoryTable();
  });

  document.getElementById('searchInput').addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    renderContent();
  });

  document.getElementById('groupSizeInput').addEventListener('input', (e) => {
    groupSize = parseInt(e.target.value) || 1;
    renderContent();
  });

  document.querySelectorAll('.tag-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.tag-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      currentFilter = e.target.getAttribute('data-filter');
      renderContent();
    });
  });

  document.getElementById('btnViewSheet').addEventListener('click', () => {
    currentView = 'sheet';
    document.getElementById('btnViewSheet').classList.add('active');
    document.getElementById('btnViewCard').classList.remove('active');
    renderContent();
  });

  document.getElementById('btnViewCard').addEventListener('click', () => {
    currentView = 'card';
    document.getElementById('btnViewCard').classList.add('active');
    document.getElementById('btnViewSheet').classList.remove('active');
    renderContent();
  });

  document.getElementById('themeToggleBtn').addEventListener('click', () => {
    const body = document.body;
    if (body.getAttribute('data-theme') === 'light') {
      body.removeAttribute('data-theme');
      document.getElementById('themeToggleBtn').innerHTML = '<i class="fas fa-sun"></i> Light Mode';
    } else {
      body.setAttribute('data-theme', 'light');
      document.getElementById('themeToggleBtn').innerHTML = '<i class="fas fa-moon"></i> Dark Mode';
    }
  });

  // Protected Reset Action
  document.getElementById('resetVotesBtn').addEventListener('click', () => {
    if (!isAdmin) {
      alert('เฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่สามารถรีเซ็ตผลโหวตได้ กรุณาเข้าสู่ระบบ Admin');
      openAdminModal();
      return;
    }

    if (confirm('🔒 ยืนยันการรีเซ็ตประวัติผลโหวตทั้งหมดในระบบใช่หรือไม่?')) {
      if (typeof db !== 'undefined' && db) {
        db.ref('votes').remove().then(() => {
          voterRecords = [];
          localStorage.setItem(VOTERS_KEY, JSON.stringify([]));
          updateUserVoteBadge();
          renderLeaderboard();
          renderContent();
          renderHistoryTable();
          alert('รีเซ็ตผลโหวตทั้งหมดเรียบร้อยแล้ว!');
        });
      } else {
        fetch('/api/reset-votes', { method: 'POST' })
          .then(() => {
            voterRecords = [];
            localStorage.setItem(VOTERS_KEY, JSON.stringify(voterRecords));
            updateUserVoteBadge();
            renderLeaderboard();
            renderContent();
            renderHistoryTable();
            alert('รีเซ็ตผลโหวตทั้งหมดเรียบร้อยแล้ว!');
          });
      }
    }
  });

  document.getElementById('exportCsvBtn').addEventListener('click', exportToCSV);
}

function getVoteCounts() {
  const counts = {};
  resortsData.forEach(r => counts[r.id] = 0);
  voterRecords.forEach(rec => {
    if (counts[rec.resortId] !== undefined) {
      counts[rec.resortId]++;
    }
  });
  return counts;
}

function updateUserVoteBadge() {
  const badge = document.getElementById('userVoteStatusBadge');
  if (!badge) return;

  if (!currentVoterName) {
    badge.innerHTML = '<i class="fas fa-exclamation-circle" style="color: var(--warning);"></i> กรุณาใส่ชื่อของคุณด้านซ้ายเพื่อลงโหวต';
    badge.style.borderColor = 'var(--warning)';
    badge.style.color = 'var(--warning)';
    return;
  }

  const myRecord = voterRecords.find(r => r.name.toLowerCase() === currentVoterName.toLowerCase());
  if (myRecord) {
    const resort = resortsData.find(r => r.id === myRecord.resortId);
    badge.innerHTML = `<i class="fas fa-check-circle"></i> คุณ (<strong>${currentVoterName}</strong>) โหวตให้: <strong>${resort ? resort.name : ''}</strong>`;
    badge.style.borderColor = 'var(--success)';
    badge.style.color = 'var(--success)';
  } else {
    badge.innerHTML = `<i class="fas fa-user-edit"></i> สวัสดีคุณ <strong>${currentVoterName}</strong> (ยังไม่ได้ลงคะแนนโหวต)`;
    badge.style.borderColor = 'var(--primary)';
    badge.style.color = 'var(--primary)';
  }
}

function getFilteredResorts() {
  const voteCounts = getVoteCounts();
  return resortsData.filter(resort => {
    const matchSearch = searchQuery === '' || 
      resort.name.toLowerCase().includes(searchQuery) ||
      resort.location.toLowerCase().includes(searchQuery) ||
      resort.highlights.some(h => h.toLowerCase().includes(searchQuery)) ||
      resort.pros.toLowerCase().includes(searchQuery);

    if (!matchSearch) return false;

    if (currentFilter === 'pool') {
      return resort.poolDetails.includes('สระว่ายน้ำ') || resort.poolDetails.includes('สระเกลือ') || resort.poolDetails.includes('สระส่วนตัว');
    }
    if (currentFilter === 'river') {
      return resort.location.includes('ลำธาร') || resort.pros.includes('ลำธาร') || resort.name.includes('ริมน้ำ') || resort.name.includes('ลำธาร');
    }
    if (currentFilter === 'breakfast') {
      return resort.breakfastIncluded === true;
    }
    if (currentFilter === 'cap20') {
      return resort.capacityMax >= 20;
    }
    if (currentFilter === 'budget') {
      return resort.priceHoliday <= 15000;
    }

    return true;
  }).sort((a, b) => {
    let valA = a[sortField];
    let valB = b[sortField];

    if (sortField === 'votes') {
      valA = voteCounts[a.id] || 0;
      valB = voteCounts[b.id] || 0;
    }

    if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
    if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });
}

function renderLeaderboard() {
  const container = document.getElementById('leaderboardContainer');
  const voteCounts = getVoteCounts();
  const totalVotes = voterRecords.length;

  const sortedIds = Object.keys(voteCounts).sort((a, b) => voteCounts[b] - voteCounts[a]);
  const winnerId = totalVotes > 0 ? sortedIds[0] : null;

  let html = '';
  sortedIds.forEach(id => {
    const resort = resortsData.find(r => r.id === id);
    if (!resort) return;

    const count = voteCounts[id] || 0;
    const percent = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
    const isWinner = id === winnerId && count > 0;

    const voters = voterRecords.filter(r => r.resortId === id).map(r => r.name);

    html += `
      <div class="leaderboard-item">
        <div class="leaderboard-item-header">
          <span class="leaderboard-item-name">
            ${isWinner ? '<span class="winner-badge"><i class="fas fa-trophy"></i> อันดับ 1</span>' : ''}
            ${resort.name}
          </span>
          <span style="font-weight: 700;">${count} คะแนน (${percent}%)</span>
        </div>
        <div class="progress-bar-bg">
          <div class="progress-bar-fill" style="width: ${percent}%;"></div>
        </div>
        ${voters.length > 0 ? `<div class="voters-names-list">👤 ผู้โหวต (${voters.length} คน): ${voters.join(', ')}</div>` : ''}
      </div>
    `;
  });

  container.innerHTML = html;
  document.getElementById('totalVotesBadge').innerText = `${totalVotes} คะแนนโหวตรวม`;
}

function handleVote(resortId) {
  if (!currentVoterName) {
    const name = prompt('กรุณาใส่ชื่อของคุณก่อนลงโหวต (เช่น สมชาย):');
    if (!name || name.trim() === '') return;
    currentVoterName = name.trim();
    localStorage.setItem(USER_NAME_KEY, currentVoterName);
    const nameInput = document.getElementById('voterNameInput');
    if (nameInput) nameInput.value = currentVoterName;
  }

  // Check if already voted for this exact resort
  const myRecord = voterRecords.find(r => (r.deviceId && r.deviceId === voterDeviceId) || r.name.toLowerCase() === currentVoterName.toLowerCase());
  const isToggleOff = myRecord && myRecord.resortId === resortId;

  if (typeof db !== 'undefined' && db) {
    // Firebase Realtime DB Mode
    const targetKey = myRecord && myRecord.deviceId ? myRecord.deviceId : voterDeviceId;
    if (isToggleOff) {
      db.ref('votes/' + targetKey).remove();
    } else {
      const d = new Date();
      const timeStr = `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth()+1).toString().padStart(2, '0')}/${d.getFullYear()} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
      db.ref('votes/' + targetKey).set({
        deviceId: targetKey,
        name: currentVoterName,
        resortId: resortId,
        time: timeStr
      });
    }
  } else {
    // Fallback Server/Local Mode
    const targetResortId = isToggleOff ? null : resortId;
    fetch('/api/votes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: currentVoterName,
        resortId: targetResortId
      })
    })
    .then(res => res.json())
    .then(data => {
      if (Array.isArray(data)) {
        voterRecords = data;
        localStorage.setItem(VOTERS_KEY, JSON.stringify(voterRecords));
        updateUserVoteBadge();
        renderLeaderboard();
        renderContent();
        renderHistoryTable();
      }
    })
    .catch(() => {
      if (isToggleOff) {
        voterRecords = voterRecords.filter(r => r.name.toLowerCase() !== currentVoterName.toLowerCase());
      } else {
        voterRecords = voterRecords.filter(r => r.name.toLowerCase() !== currentVoterName.toLowerCase());
        const d = new Date();
        const timeStr = `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth()+1).toString().padStart(2, '0')}/${d.getFullYear()} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
        voterRecords.push({
          deviceId: voterDeviceId,
          name: currentVoterName,
          resortId: resortId,
          time: timeStr
        });
      }
      localStorage.setItem(VOTERS_KEY, JSON.stringify(voterRecords));
      updateUserVoteBadge();
      renderLeaderboard();
      renderContent();
      renderHistoryTable();
    });
  }
}

function renderHistoryTable() {
  const container = document.getElementById('historyTableContainer');
  if (!container) return;

  if (voterRecords.length === 0) {
    container.innerHTML = `<div style="text-align: center; color: var(--text-sub); padding: 24px;">ยังไม่มีประวัติการลงโหวต</div>`;
    return;
  }

  let rows = '';
  [...voterRecords].reverse().forEach(rec => {
    const resort = resortsData.find(r => r.id === rec.resortId);
    const idParam = rec.deviceId ? rec.deviceId : rec.name;
    rows += `
      <tr>
        <td style="font-weight: 600; color: var(--primary);">👤 ${rec.name}</td>
        <td style="font-weight: 600;">🏡 ${resort ? resort.name : ''}</td>
        <td style="color: var(--text-sub); font-size: 0.85rem;">⏰ ${rec.time}</td>
        <td>
          <button onclick="removeVoter('${idParam}', '${rec.name}')" style="background: transparent; border: 1px solid var(--accent); color: var(--accent); border-radius: 4px; padding: 2px 8px; cursor: pointer; font-size: 0.75rem;">
            ลบการโหวต
          </button>
        </td>
      </tr>
    `;
  });

  container.innerHTML = `
    <table class="history-table">
      <thead>
        <tr>
          <th>ชื่อผู้โหวต</th>
          <th>ที่พักที่เลือก</th>
          <th>เวลาที่ลงโหวต</th>
          <th>จัดการ</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
  `;
}

function removeVoter(identifier, voterName) {
  if (!isAdmin && currentVoterName.toLowerCase() !== voterName.toLowerCase() && voterDeviceId !== identifier) {
    alert('คุณสามารถลบได้เฉพาะรายการโหวตของคุณเอง หากต้องการลบของผู้อื่น กรุณาเข้าสู่ระบบ Admin');
    openAdminModal();
    return;
  }

  if (confirm(`ต้องการลบการโหวตของคุณ ${voterName} ใช่หรือไม่?`)) {
    if (typeof db !== 'undefined' && db) {
      const target = voterRecords.find(r => r.deviceId === identifier || r.name.toLowerCase() === voterName.toLowerCase());
      const keyToDelete = target && target.deviceId ? target.deviceId : identifier;
      db.ref('votes/' + keyToDelete).remove();
    } else {
      fetch('/api/votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: voterName,
          resortId: null
        })
      })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          voterRecords = data;
          localStorage.setItem(VOTERS_KEY, JSON.stringify(voterRecords));
          updateUserVoteBadge();
          renderLeaderboard();
          renderContent();
          renderHistoryTable();
        }
      })
      .catch(() => {
        voterRecords = voterRecords.filter(r => r.name.toLowerCase() !== voterName.toLowerCase());
        localStorage.setItem(VOTERS_KEY, JSON.stringify(voterRecords));
        updateUserVoteBadge();
        renderLeaderboard();
        renderContent();
        renderHistoryTable();
      });
    }

    if (currentVoterName.toLowerCase() === voterName.toLowerCase()) {
      currentVoterName = '';
      localStorage.removeItem(USER_NAME_KEY);
      const nameInput = document.getElementById('voterNameInput');
      if (nameInput) nameInput.value = '';
    }
    updateUserVoteBadge();
  }
}

function renderContent() {
  const container = document.getElementById('mainContentArea');
  const resorts = getFilteredResorts();

  if (resorts.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 48px; background: var(--bg-card); border-radius: var(--radius);">
        <i class="fas fa-search" style="font-size: 3rem; color: var(--text-sub); margin-bottom: 16px;"></i>
        <h3>ไม่พบที่พักที่ตรงกับเงื่อนไขการค้นหา</h3>
        <p style="color: var(--text-sub);">ลองเปลี่ยนคำค้นหาหรือรีเซ็ตตัวกรอง</p>
      </div>
    `;
    return;
  }

  if (currentView === 'sheet') {
    renderSheetView(container, resorts);
  } else {
    renderCardView(container, resorts);
  }
}

function renderSheetView(container, resorts) {
  const voteCounts = getVoteCounts();
  let rowsHtml = '';

  resorts.forEach(resort => {
    const voteCount = voteCounts[resort.id] || 0;
    const myRecord = voterRecords.find(r => r.name.toLowerCase() === currentVoterName.toLowerCase());
    const isVoted = myRecord && myRecord.resortId === resort.id;
    
    const avgHolidayPerPerson = Math.round(resort.priceHoliday / groupSize);

    rowsHtml += `
      <tr>
        <td>
          <div class="resort-name-cell">${resort.name}</div>
          <span class="resort-type-tag">${resort.type}</span>
        </td>
        <td>
          <div style="font-size: 0.8rem;"><i class="fas fa-map-marker-alt" style="color: var(--accent);"></i> ${resort.location}</div>
          <a href="${resort.googleMap}" target="_blank" style="display: inline-flex; align-items: center; gap: 4px; color: var(--primary); font-size: 0.75rem; margin-top: 2px; text-decoration: none;">
            <i class="fas fa-external-link-alt"></i> แผนที่
          </a>
        </td>
        <td>
          <div class="price-tag">฿${resort.priceHoliday.toLocaleString()}</div>
          <div class="price-avg-per-person">~฿${avgHolidayPerPerson.toLocaleString()} / คน (${groupSize} คน)</div>
        </td>
        <td>
          <span class="pill-badge blue"><i class="fas fa-users"></i> ${resort.capacityDisplay}</span>
          <div style="font-size: 0.75rem; color: var(--text-sub); margin-top: 2px;">
            <i class="fas fa-bed" style="color: var(--primary);"></i> ${resort.bedrooms} นอน / <i class="fas fa-bath" style="color: var(--purple);"></i> ${resort.bathrooms} น้ำ
          </div>
        </td>
        <td style="font-size: 0.8rem;">
          <div>${resort.poolDetails}</div>
        </td>
        <td style="font-size: 0.8rem;">
          <div><strong>อาหารเช้า:</strong> ${resort.breakfastDetail}</div>
          <div style="margin-top: 2px; color: var(--text-sub); font-size: 0.75rem;">
            ${resort.freebies.slice(0, 2).map(f => `<div>• ${f}</div>`).join('')}
          </div>
        </td>
        <td style="font-size: 0.8rem;">
          <div style="color: #34d399; margin-bottom: 2px;"><strong>ข้อดี:</strong> ${resort.pros}</div>
          <div style="color: #f43f5e;"><strong>ข้อเสีย:</strong> ${resort.cons}</div>
        </td>
        <td style="text-align: center; width: 100px;">
          <button onclick="openModal('${resort.id}')" style="padding: 4px 8px; background: rgba(255,255,255,0.08); border: 1px solid var(--border-color); color: var(--primary); font-size: 0.75rem; border-radius: 4px; cursor: pointer;">
            <i class="fas fa-file-alt"></i> รายละเอียด
          </button>
        </td>
        <td style="text-align: center; width: 110px;">
          <button class="vote-btn ${isVoted ? 'voted' : ''}" onclick="handleVote('${resort.id}')">
            <i class="${isVoted ? 'fas fa-check-circle' : 'far fa-heart'}"></i>
            ${isVoted ? 'โหวตแล้ว' : 'กดโหวต'} (${voteCount})
          </button>
        </td>
      </tr>
    `;
  });

  container.innerHTML = `
    <div class="sheet-wrapper">
      <table class="sheet-table">
        <thead>
          <tr>
            <th onclick="changeSort('name')">
              <div class="th-content">ชื่อที่พัก ${getSortIcon('name')}</div>
            </th>
            <th>
              <div class="th-content">ทำเล / แผนที่</div>
            </th>
            <th onclick="changeSort('priceHoliday')">
              <div class="th-content">ราคาวันหยุด ${getSortIcon('priceHoliday')}</div>
            </th>
            <th onclick="changeSort('capacityMax')">
              <div class="th-content">ความจุ & ห้อง ${getSortIcon('capacityMax')}</div>
            </th>
            <th>
              <div class="th-content">สระว่ายน้ำ / จากุชชี่</div>
            </th>
            <th>
              <div class="th-content">อาหารเช้า & ของแถม</div>
            </th>
            <th>
              <div class="th-content">จุดเด่น & ข้อดี/ข้อเสีย</div>
            </th>
            <th>
              <div class="th-content">ข้อมูล</div>
            </th>
            <th onclick="changeSort('votes')">
              <div class="th-content">ลงโหวต ${getSortIcon('votes')}</div>
            </th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </div>
  `;
}

function renderCardView(container, resorts) {
  const voteCounts = getVoteCounts();
  let cardsHtml = '';

  resorts.forEach(resort => {
    const voteCount = voteCounts[resort.id] || 0;
    const myRecord = voterRecords.find(r => r.name.toLowerCase() === currentVoterName.toLowerCase());
    const isVoted = myRecord && myRecord.resortId === resort.id;
    const avgHolidayPerPerson = Math.round(resort.priceHoliday / groupSize);

    cardsHtml += `
      <div class="resort-card">
        <div class="card-content">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 4px;">
            <span class="resort-type-tag">${resort.type}</span>
            <span class="card-votes-count" style="position: static; font-size: 0.8rem; padding: 2px 8px;"><i class="fas fa-heart"></i> ${voteCount} โหวต</span>
          </div>
          <div class="card-title">${resort.name}</div>
          <div class="card-location"><i class="fas fa-map-marker-alt" style="color: var(--accent);"></i> ${resort.location}</div>
          
          <div class="card-price-row">
            <div>
              <div style="font-size: 0.75rem; color: var(--text-sub);">ราคาวันหยุด / คืน</div>
              <div class="card-price">฿${resort.priceHoliday.toLocaleString()}</div>
            </div>
            <div style="text-align: right;">
              <div style="font-size: 0.75rem; color: var(--warning);">เฉลี่ยต่อคน (${groupSize} ท่าน)</div>
              <div style="font-weight: 700; color: var(--warning);">~฿${avgHolidayPerPerson.toLocaleString()} / คน</div>
            </div>
          </div>

          <div class="card-specs">
            <div class="spec-item"><i class="fas fa-users" style="color: var(--primary);"></i> ${resort.capacityDisplay}</div>
            <div class="spec-item"><i class="fas fa-bed" style="color: var(--purple);"></i> ${resort.bedrooms} ห้องนอน (${resort.bathrooms} น้ำ)</div>
            <div class="spec-item" style="grid-column: span 2;">
              <i class="fas fa-utensils" style="color: var(--success);"></i> ${resort.breakfastDetail}
            </div>
          </div>

          <div style="font-size: 0.85rem; color: var(--text-sub); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
            <strong>จุดเด่น:</strong> ${resort.pros}
          </div>

          <div class="card-actions">
            <button class="btn-secondary" onclick="openModal('${resort.id}')" style="flex: 1;">
              <i class="fas fa-file-alt"></i> รายละเอียดที่พัก
            </button>
            <button class="vote-btn ${isVoted ? 'voted' : ''}" onclick="handleVote('${resort.id}')" style="flex: 1;">
              <i class="${isVoted ? 'fas fa-check-circle' : 'far fa-heart'}"></i>
              ${isVoted ? 'โหวตแล้ว' : 'โหวต'}
            </button>
          </div>
        </div>
      </div>
    `;
  });

  container.innerHTML = `<div class="cards-grid">${cardsHtml}</div>`;
}

function changeSort(field) {
  if (sortField === field) {
    sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
  } else {
    sortField = field;
    sortDirection = 'asc';
  }
  renderContent();
}

function getSortIcon(field) {
  if (sortField !== field) return '<i class="fas fa-sort" style="opacity: 0.3;"></i>';
  return sortDirection === 'asc' ? '<i class="fas fa-sort-up"></i>' : '<i class="fas fa-sort-down"></i>';
}

function openModal(resortId) {
  const resort = resortsData.find(r => r.id === resortId);
  if (!resort) return;

  const modal = document.getElementById('resortModal');
  const title = document.getElementById('modalTitle');
  const details = document.getElementById('modalDetails');

  title.innerText = resort.name;

  details.innerHTML = `
    <div>
      <div class="modal-section-title"><i class="fas fa-info-circle"></i> รายละเอียดห้องพัก & ความจุ</div>
      <ul class="feature-list">
        <li><i class="fas fa-check"></i> <strong>ประเภท:</strong> ${resort.type}</li>
        <li><i class="fas fa-check"></i> <strong>ความจุ:</strong> ${resort.capacityDisplay}</li>
        <li><i class="fas fa-check"></i> <strong>จำนวนห้อง:</strong> ${resort.bedrooms} ห้องนอน / ${resort.bathrooms} ห้องน้ำ</li>
        <li><i class="fas fa-check"></i> <strong>รายละเอียดเตียง:</strong> ${resort.roomBreakdown}</li>
        <li><i class="fas fa-check"></i> <strong>สระว่ายน้ำ/อ่าง:</strong> ${resort.poolDetails}</li>
        <li><i class="fas fa-check"></i> <strong>อาหารเช้า:</strong> ${resort.breakfastDetail}</li>
      </ul>
    </div>

    <div>
      <div class="modal-section-title"><i class="fas fa-gift"></i> ของแถมฟรี & สิ่งอำนวยความสะดวก</div>
      <ul class="feature-list">
        ${resort.freebies.map(f => `<li><i class="fas fa-gift" style="color: var(--accent);"></i> ${f}</li>`).join('')}
      </ul>
      <div style="margin-top: 16px;">
        <a href="${resort.googleMap}" target="_blank" class="btn-secondary" style="display: inline-flex; align-items: center; gap: 8px; text-decoration: none; width: 100%; justify-content: center;">
          <i class="fas fa-map-marked-alt"></i> เปิดดูแผนที่ Google Maps / ลิงก์ที่พัก
        </a>
      </div>
    </div>
  `;

  modal.classList.add('active');
}

function closeModal() {
  document.getElementById('resortModal').classList.remove('active');
}

function exportToCSV() {
  let csv = 'ชื่อที่พัก,ประเภท,ทำเล,ราคาวันหยุด/เสาร์-อาทิตย์,จำนวนห้องนอน,จำนวนห้องน้ำ,ความจุสูงสุด,อาหารเช้า,คะแนนโหวต\n';
  const voteCounts = getVoteCounts();
  
  resortsData.forEach(r => {
    const voteCount = voteCounts[r.id] || 0;
    csv += `"${r.name}","${r.type}","${r.location}",${r.priceHoliday},${r.bedrooms},${r.bathrooms},"${r.capacityDisplay}","${r.breakfastDetail.replace(/"/g, '""')}",${voteCount}\n`;
  });

  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `สรุปเปรียบเทียบที่พักนครนายก_วันหยุด_${new Date().toISOString().slice(0,10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
