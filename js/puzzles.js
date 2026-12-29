import { sound } from './audio.js';

let activeOnClose = null;

export function openPuzzleUI({ id, title, subtitle, render, onClose }) {
  const modal = document.getElementById('puzzle-modal');
  const titleEl = document.getElementById('puzzle-title');
  const subEl = document.getElementById('puzzle-subtitle');
  const bodyEl = document.getElementById('puzzle-content');
  const feedbackEl = document.getElementById('puzzle-feedback');

  activeOnClose = onClose || null;
  titleEl.textContent = title;
  subEl.textContent = subtitle || '';
  feedbackEl.textContent = '';
  feedbackEl.className = 'puzzle-feedback';
  bodyEl.innerHTML = '';

  const setFeedback = (msg, type = 'error') => {
    feedbackEl.textContent = msg;
    feedbackEl.className = `puzzle-feedback ${type}`;
  };

  render(bodyEl, setFeedback, () => {
    closePuzzleUI(true);
  });

  modal.classList.remove('hidden');
}

export function setPuzzleCloseHandler(fn) {
  activeOnClose = fn;
}

export function closePuzzleUI(solved = false) {
  document.getElementById('puzzle-modal').classList.add('hidden');
  const cb = activeOnClose;
  activeOnClose = null;
  if (cb) cb(solved);
}

// Shared helper: DD/MM/YY keypad for family birthdates
function createBirthdayPad(labelText) {
  let value = '';
  const wrap = document.createElement('div');
  wrap.className = 'bday-pad-wrap';

  const lbl = document.createElement('div');
  lbl.className = 'bday-label';
  lbl.textContent = labelText;

  const disp = document.createElement('div');
  disp.className = 'bday-display';

  const renderDisp = () => {
    const p = value.padEnd(6, '_');
    disp.textContent = `${p.slice(0, 2)} / ${p.slice(2, 4)} / ${p.slice(4, 6)}`;
  };
  renderDisp();

  const keypad = document.createElement('div');
  keypad.className = 'bday-keypad';
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Xóa', '0', '←'].forEach((k) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bday-key';
    btn.textContent = k;
    btn.onclick = () => {
      if (k === 'Xóa') {
        value = '';
        sound.playClick(420);
      } else if (k === '←') {
        value = value.slice(0, -1);
        sound.playClick(460);
      } else if (value.length < 6) {
        value += k;
        sound.playClick(600 + Number(k) * 24);
      }
      renderDisp();
    };
    keypad.appendChild(btn);
  });

  wrap.append(lbl, disp, keypad);
  return {
    el: wrap,
    getValue: () => value,
    clear: () => {
      value = '';
      renderDisp();
    },
  };
}

// 1. Trang's Door Birthday Lock (09/08/2005 -> 090805)
export function showTrangDoorPuzzle(onSolved) {
  openPuzzleUI({
    id: 'door_trang',
    title: 'KHÓA MẬT MÃ PHÒNG TRANG',
    subtitle: 'Nhập ngày sinh của Trang (DD/MM/YY). Gợi ý: Soi Đèn UV [Q] lên Tranh Gia Đình ở Sảnh Chính.',
    render: (container, setFeedback, done) => {
      const pad = createBirthdayPad('Ngày / Tháng / 2 số cuối Năm sinh của Trang');

      const actions = document.createElement('div');
      actions.className = 'puzzle-actions';
      const submit = document.createElement('button');
      submit.className = 'btn-primary';
      submit.textContent = 'MỞ KHÓA CỬA';
      submit.onclick = () => {
        if (pad.getValue() === '090805') {
          sound.playUnlock();
          setFeedback('Cạch! Đúng ngày sinh của Trang (09/08/2005) — Cánh cửa mở ra!', 'success');
          setTimeout(() => {
            onSolved();
            done();
          }, 700);
        } else {
          sound.playError();
          setFeedback('Sai mật mã! Hãy nhập 6 số DDMMYY (ví dụ 09/08/2005 → 090805).', 'error');
        }
      };

      actions.appendChild(submit);
      container.append(pad.el, actions);
    },
  });
}

// 2. Circuit Breaker Lights-Out Logic Puzzle (5 switches, adjacent toggle)
export function showCircuitBreakerPuzzle(alreadySolved, onSolved) {
  if (alreadySolved) {
    openPuzzleUI({
      id: 'breaker_done',
      title: 'BẢNG CẦU DAO TỔNG',
      subtitle: 'Nguồn điện khẩn cấp đã được khôi phục hoàn toàn.',
      render: (container) => {
        container.innerHTML = '<p style="text-align:center;color:#58d68d;font-weight:700;">Tất cả 5 cầu dao đang hoạt động ổn định. Phòng Đăng đã có điện!</p>';
      },
    });
    return;
  }

  const state = [true, true, true, false, false];

  openPuzzleUI({
    id: 'puzzle_breaker',
    title: 'BẢNG CẦU DAO TỔNG (CẤP ĐIỆN PHÒNG ĐĂNG)',
    subtitle: 'Quy tắc: Gạt 1 cầu dao sẽ đảo trạng thái chính nó và 2 cầu dao kề bên. Hãy bật XANH cả 5 đèn!',
    render: (container, setFeedback, done) => {
      const row = document.createElement('div');
      row.className = 'breaker-row';

      const renderButtons = () => {
        row.innerHTML = '';
        state.forEach((isOn, idx) => {
          const btn = document.createElement('button');
          btn.className = `breaker-btn ${isOn ? 'on' : ''}`;
          btn.innerHTML = `
            <span class="breaker-led"></span>
            <span style="font-size:20px">${isOn ? 'BẬT' : 'TẮT'}</span>
            <small style="color:#9da3b0">Số ${idx + 1}</small>
          `;
          btn.onclick = () => {
            sound.playClick(isOn ? 420 : 680);
            [idx - 1, idx, idx + 1].forEach((n) => {
              if (n >= 0 && n < state.length) state[n] = !state[n];
            });
            renderButtons();

            if (state.every(Boolean)) {
              sound.playUnlock();
              setFeedback('RẦM! Điện hành lang phía Bắc và phòng Đăng đã sáng trở lại!', 'success');
              setTimeout(() => {
                onSolved();
                done();
              }, 850);
            }
          };
          row.appendChild(btn);
        });
      };

      const resetBtn = document.createElement('button');
      resetBtn.className = 'btn-secondary';
      resetBtn.textContent = 'Đặt lại công tắc';
      resetBtn.onclick = () => {
        state[0] = true; state[1] = true; state[2] = true; state[3] = false; state[4] = false;
        renderButtons();
      };

      const actions = document.createElement('div');
      actions.className = 'puzzle-actions';
      actions.appendChild(resetBtn);

      renderButtons();
      container.append(row, actions);
    },
  });
}

// 3. Trang's Music Box Puzzle (Needs Wind Key + Lullaby Notes: Đồ - Mi - Sol - La)
export function showMusicBoxPuzzle(hasWindKey, onSolved) {
  if (!hasWindKey) {
    openPuzzleUI({
      id: 'musicbox_locked',
      title: 'HỘP NHẠC KÝ ỨC CỦA TRANG',
      subtitle: 'Cơ cấu xoay bị kẹt vì thiếu Dây Cót Đồng.',
      render: (container) => {
        container.innerHTML = `
          <p style="text-align:center;line-height:1.6;">
            Hộp nhạc im lìm. Trên mặt gỗ khắc hình 4 nốt nhạc đang đợi dây cót để phát tiếng.<br/>
            <span style="color:#f2b866;">Hãy tìm <strong>Dây Cót Hộp Nhạc</strong> ở Khu Bếp phía Tây trước.</span>
          </p>`;
      },
    });
    return;
  }

  const notes = [
    { name: 'ĐỒ', freq: 261.63 },
    { name: 'RÊ', freq: 293.66 },
    { name: 'MI', freq: 329.63 },
    { name: 'SOL', freq: 392.0 },
    { name: 'LA', freq: 440.0 },
  ];
  const target = ['ĐỒ', 'MI', 'SOL', 'LA'];
  const entered = [];

  openPuzzleUI({
    id: 'musicbox_solve',
    title: 'HỘP NHẠC KÝ ỨC (ĐÃ LẮP DÂY CÓT)',
    subtitle: 'Gợi ý: Soi Đèn UV [Q] lên bức tường phía Nam trong phòng Trang để xem 4 nốt bài hát ru của mẹ.',
    render: (container, setFeedback, done) => {
      const slotsDiv = document.createElement('div');
      slotsDiv.className = 'music-slots';

      const renderSlots = () => {
        slotsDiv.innerHTML = '';
        for (let i = 0; i < 4; i++) {
          const s = document.createElement('div');
          s.className = 'music-slot';
          s.textContent = entered[i] || `Nốt ${i + 1}`;
          slotsDiv.appendChild(s);
        }
      };

      const btnsDiv = document.createElement('div');
      btnsDiv.className = 'note-buttons';

      notes.forEach((n) => {
        const b = document.createElement('button');
        b.className = 'note-btn';
        b.textContent = n.name;
        b.onclick = () => {
          sound.playNote(n.freq, 0.5);
          if (entered.length < 4) {
            entered.push(n.name);
            renderSlots();
          }
          if (entered.length === 4) {
            if (entered.every((v, idx) => v === target[idx])) {
              sound.playUnlock();
              setFeedback('Giai điệu hát ru vang lên... Cánh tủ gỗ phòng Trang bật mở!', 'success');
              setTimeout(() => {
                onSolved();
                done();
              }, 900);
            } else {
              sound.playError();
              setFeedback('Sai giai điệu! Soi Đèn UV [Q] lên tường phòng Trang để xem đúng 4 nốt.', 'error');
              setTimeout(() => {
                entered.length = 0;
                renderSlots();
              }, 700);
            }
          }
        };
        btnsDiv.appendChild(b);
      });

      const reset = document.createElement('button');
      reset.className = 'btn-secondary';
      reset.textContent = 'Xóa nốt đã chọn';
      reset.onclick = () => {
        entered.length = 0;
        renderSlots();
      };

      const actions = document.createElement('div');
      actions.className = 'puzzle-actions';
      actions.appendChild(reset);

      renderSlots();
      container.append(slotsDiv, btnsDiv, actions);
    },
  });
}

// 4. Dang's Birthday (20/09/2005 -> 200905) & Clock Lock (00:15)
export function showDangDoorPuzzle(powerOn, onSolved) {
  if (!powerOn) {
    openPuzzleUI({
      id: 'dang_nopower',
      title: 'CỬA PHÒNG ĐĂNG — MẤT NGUỒN',
      subtitle: 'Bảng điều khiển điện tử tối đen.',
      render: (container) => {
        container.innerHTML = `
          <p style="text-align:center;line-height:1.6;">
            Khóa điện từ không có điện.<br/>
            <span style="color:#f2b866;">Hãy xuống <strong>Khu Bếp (phía Tây)</strong> và bật 5 công tắc trên <strong>Bảng Cầu Dao Tổng</strong> trước.</span>
          </p>`;
      },
    });
    return;
  }

  let hour = 11;
  let minute = 0;

  openPuzzleUI({
    id: 'dang_astro',
    title: 'KHÓA SINH NHẬT ĐĂNG & ĐỒNG HỒ',
    subtitle: 'Nhập ngày sinh của Đăng (DD/MM/YY) và chỉnh đồng hồ về đúng giờ mất điện ngoài hành lang (00:15).',
    render: (container, setFeedback, done) => {
      const panel = document.createElement('div');
      panel.className = 'astro-panel';

      const pad = createBirthdayPad('Ngày sinh Đăng (20/09/2005 → 200905)');

      const clockBox = document.createElement('div');
      clockBox.className = 'clock-box';
      clockBox.innerHTML = '<h4 style="color:#f2b866;margin-bottom:8px;">Đồng Hồ Ký Ức</h4>';

      const timeDisplay = document.createElement('div');
      timeDisplay.className = 'freq-display';
      const updateTimeText = () => {
        const hh = String(hour).padStart(2, '0');
        const mm = String(minute).padStart(2, '0');
        timeDisplay.textContent = `${hh}:${mm}`;
      };
      updateTimeText();

      const timeControls = document.createElement('div');
      timeControls.className = 'puzzle-actions';
      const btnH = document.createElement('button');
      btnH.className = 'btn-secondary';
      btnH.textContent = '+1 Giờ';
      btnH.onclick = () => {
        hour = (hour + 1) % 24;
        updateTimeText();
        sound.playClick(600);
      };
      const btnM = document.createElement('button');
      btnM.className = 'btn-secondary';
      btnM.textContent = '+5 Phút';
      btnM.onclick = () => {
        minute = (minute + 5) % 60;
        updateTimeText();
        sound.playClick(660);
      };
      timeControls.append(btnH, btnM);
      clockBox.append(timeDisplay, timeControls);

      panel.append(pad.el, clockBox);

      const actions = document.createElement('div');
      actions.className = 'puzzle-actions';
      const unlockBtn = document.createElement('button');
      unlockBtn.className = 'btn-primary';
      unlockBtn.textContent = 'KÍCH HOẠT MỞ KHÓA';
      unlockBtn.onclick = () => {
        const bdayOk = pad.getValue() === '200905';
        const timeOk = hour === 0 && minute === 15;
        if (bdayOk && timeOk) {
          sound.playUnlock();
          setFeedback('Khóa điện từ mở chốt! Đăng đang ở bên trong!', 'success');
          setTimeout(() => {
            onSolved();
            done();
          }, 800);
        } else {
          sound.playError();
          setFeedback('Chưa khớp! Hãy nhập đúng sinh nhật Đăng (200905) và đồng hồ 00:15.', 'error');
        }
      };
      actions.appendChild(unlockBtn);

      container.append(panel, actions);
    },
  });
}

// 5A. Antique Radio Frequency Puzzle (89.4 MHz)
export function showRadioPuzzle(onTuned) {
  openPuzzleUI({
    id: 'puzzle_radio',
    title: 'ĐÀI RADIO CỔ CỦA MẸ TOÀN',
    subtitle: 'Dò đúng tần số ký ức để nghe lời nhắn giữa nhiễu sóng (Gợi ý UV trong phòng Đăng).',
    render: (container, setFeedback) => {
      const box = document.createElement('div');
      box.className = 'radio-box';

      const display = document.createElement('div');
      display.className = 'freq-display';
      display.textContent = '86.0 MHz';

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = '850';
      slider.max = '950';
      slider.value = '860';
      slider.className = 'freq-slider';

      const msg = document.createElement('p');
      msg.style.marginTop = '14px';
      msg.style.minHeight = '48px';
      msg.style.lineHeight = '1.5';
      msg.textContent = '...xè xè... (Chưa bắt được tín hiệu rõ ràng)';

      slider.oninput = () => {
        const freq = (Number(slider.value) / 10).toFixed(1);
        display.textContent = `${freq} MHz`;
        const dist = Math.abs(Number(freq) - 89.4);
        const clarity = Math.max(0, 1 - dist / 2.5);
        sound.playRadioBurst(clarity);

        if (dist < 0.05) {
          display.style.color = '#58d68d';
          msg.innerHTML = '<strong style="color:#58d68d;">[Giọng Mẹ Toàn trong trẻo]:</strong> "Anh Sơn... hãy xếp 4 mốc ký ức trên Bàn Thờ theo thứ tự: <em>01/10/1980 (Mẹ Toàn) → 09/08/2005 (Trang) → 20/09/2005 (Đăng) → 2026 (Đêm Bão)</em>, và nhập mật mã ngày sinh của em (011080)!"';
          setFeedback('Đã bắt trúng tần số 89.4 MHz! Ghi nhớ thứ tự & mật mã cho Bàn Thờ.', 'success');
          sound.playVoiceClip('toan_radio', 'radio', 'Mẹ Toàn', 'Anh Sơn, hãy xếp bốn mốc ký ức trên bàn thờ theo thứ tự một tháng mười năm một nghìn chín trăm tám mươi, chín tháng tám năm hai nghìn không trăm lẻ năm, hai mươi tháng chín năm hai nghìn không trăm lẻ năm, rồi hai nghìn không trăm hai sáu, và nhập mật mã ngày sinh của em.');
          onTuned();
        } else if (dist < 1.0) {
          display.style.color = '#f2b866';
          msg.textContent = '...tiếng thì thầm đứt quãng... "...01/10/1980... rồi tháng 8, tháng 9 năm 2005..."';
          setFeedback('');
        } else {
          display.style.color = '#ffad5c';
          msg.textContent = '...xè xè... (Nhiễu sóng mạnh)';
          setFeedback('');
        }
      };

      box.append(display, slider, msg);
      container.appendChild(box);
    },
  });
}

// 5B. Ancestral Altar 4-Plaque Timeline + Mẹ Toàn's Birthday Code (011080)
export function showAltarPuzzle(alreadySolved, onSolved) {
  if (alreadySolved) {
    openPuzzleUI({
      id: 'altar_done',
      title: 'BÀN THỜ KÝ ỨC ĐÃ KHAI MỞ',
      subtitle: 'Vách kính giam giữ Mẹ Toàn đã tan biến.',
      render: (container) => {
        container.innerHTML = '<p style="text-align:center;color:#58d68d;">4 kỷ vật đã yên vị. Hãy vào phòng ngủ bên cạnh đón Mẹ Toàn!</p>';
      },
    });
    return;
  }

  const plaques = [
    { id: '090805', title: 'Tập Vẽ Của Trang', desc: 'Sinh ngày 09/08/2005' },
    { id: '011080', title: 'Mặt Dây Chuyền Mẹ Toàn', desc: 'Sinh ngày 01/10/1980' },
    { id: '2026', title: 'Mảnh Kính Đêm Bão', desc: 'Khoảnh khắc 00:15 năm 2026' },
    { id: '200905', title: 'Chiếc La Bàn Của Đăng', desc: 'Sinh ngày 20/09/2005' },
  ];
  const target = ['011080', '090805', '200905', '2026'];
  const chosen = [];

  openPuzzleUI({
    id: 'puzzle_altar',
    title: 'BÀN THỜ KÝ ỨC — XẾP KỶ VẬT & MẬT MÃ MẸ TOÀN',
    subtitle: 'Bước 1: Xếp 4 kỷ vật theo đúng dòng thời gian. Bước 2: Nhập mật mã ngày sinh Mẹ Toàn (DD/MM/YY).',
    render: (container, setFeedback, done) => {
      const orderDiv = document.createElement('div');
      orderDiv.className = 'plaque-order';

      const renderOrder = () => {
        orderDiv.innerHTML = '';
        for (let i = 0; i < 4; i++) {
          const slot = document.createElement('div');
          slot.className = 'order-slot';
          const item = plaques.find((p) => p.id === chosen[i]);
          slot.textContent = item ? `${i + 1}. ${item.title}` : `Vị trí ${i + 1}`;
          orderDiv.appendChild(slot);
        }
      };

      const grid = document.createElement('div');
      grid.className = 'plaques-grid';
      plaques.forEach((p) => {
        const btn = document.createElement('button');
        btn.className = 'plaque-btn';
        btn.innerHTML = `<strong style="color:#f2b866;">${p.title}</strong><br/><small style="color:#b8bec9;">${p.desc}</small>`;
        btn.onclick = () => {
          if (chosen.includes(p.id) || chosen.length >= 4) return;
          sound.playClick(640);
          chosen.push(p.id);
          renderOrder();
        };
        grid.appendChild(btn);
      });

      const pad = createBirthdayPad('Mật mã ngày sinh Mẹ Toàn (01/10/1980 → DDMMYY)');

      const reset = document.createElement('button');
      reset.className = 'btn-secondary';
      reset.textContent = 'Xếp lại kỷ vật';
      reset.onclick = () => {
        chosen.length = 0;
        renderOrder();
      };

      const submit = document.createElement('button');
      submit.className = 'btn-primary';
      submit.textContent = 'KHAI MỞ VÁCH KÍNH';
      submit.onclick = () => {
        const orderOk = chosen.length === 4 && chosen.every((id, idx) => id === target[idx]);
        const codeOk = pad.getValue() === '011080';
        if (orderOk && codeOk) {
          sound.playUnlock();
          setFeedback('Tiếng chuông ngân vang... Vách kính vỡ tan, Mẹ Toàn đã được tự do!', 'success');
          setTimeout(() => {
            onSolved();
            done();
          }, 950);
        } else if (!orderOk) {
          sound.playError();
          setFeedback('Thứ tự kỷ vật chưa đúng! Hãy xếp theo năm: 1980 → 09/08/2005 → 20/09/2005 → 2026.', 'error');
        } else {
          sound.playError();
          setFeedback('Sai mật mã ngày sinh Mẹ Toàn! Nhập 6 số DDMMYY (01/10/1980 → 011080).', 'error');
        }
      };

      const actions = document.createElement('div');
      actions.className = 'puzzle-actions';
      actions.append(reset, submit);

      renderOrder();
      container.append(orderDiv, grid, pad.el, actions);
    },
  });
}
