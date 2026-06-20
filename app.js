// 로컬 스토리지 키
const STORAGE_KEY = 'splitscribe_data';

// 상태
let subscriptions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

// DOM Elements
const form = document.getElementById('subscriptionForm');
const serviceNameSelect = document.getElementById('serviceName');
const customServiceNameInput = document.getElementById('customServiceName');
const totalAmountInput = document.getElementById('totalAmount');
const peopleCountInput = document.getElementById('peopleCount');
const splitAmountDisplay = document.getElementById('splitAmountDisplay');
const subscriptionList = document.getElementById('subscriptionList');
const notificationArea = document.getElementById('notificationArea');

// 1인당 금액 계산
function calculateSplit() {
    const total = parseFloat(totalAmountInput.value) || 0;
    const people = parseInt(peopleCountInput.value) || 1;
    const split = Math.round(total / people);
    splitAmountDisplay.innerText = `${split.toLocaleString()} 원`;
}

totalAmountInput.addEventListener('input', calculateSplit);
peopleCountInput.addEventListener('input', calculateSplit);

// 직접 입력 토글
function toggleCustomService() {
    if (serviceNameSelect.value === 'Custom') {
        customServiceNameInput.classList.remove('hidden');
        customServiceNameInput.required = true;
    } else {
        customServiceNameInput.classList.add('hidden');
        customServiceNameInput.required = false;
    }
}

// 폼 제출 (새 구독 추가)
form.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = serviceNameSelect.value === 'Custom' ? customServiceNameInput.value : serviceNameSelect.value;
    const total = parseFloat(totalAmountInput.value);
    const people = parseInt(peopleCountInput.value);
    const paymentDate = parseInt(document.getElementById('paymentDate').value);
    const settlementDate = parseInt(document.getElementById('settlementDate').value);
    const notifyDays = parseInt(document.getElementById('notifyDays').value);
    const channel = document.getElementById('notificationChannel').value;

    const splitAmount = Math.round(total / people);

    const newSub = {
        id: Date.now().toString(),
        name,
        total,
        people,
        splitAmount,
        paymentDate,
        settlementDate,
        notifyDays,
        channel,
        isSettled: false, // 이번 달 정산 완료 여부
        createdAt: new Date().toISOString()
    };

    subscriptions.push(newSub);
    saveData();
    renderList();
    form.reset();
    calculateSplit();
    serviceNameSelect.value = 'Netflix';
    toggleCustomService();
});

function toggleSettlement(id) {
    const sub = subscriptions.find(s => s.id === id);
    if (sub) {
        sub.isSettled = !sub.isSettled;
        saveData();
        renderList();
    }
}

function deleteSubscription(id) {
    subscriptions = subscriptions.filter(s => s.id !== id);
    saveData();
    renderList();
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(subscriptions));
    checkNotifications(); // 데이터 변경 시 알림도 다시 체크
}

function renderList() {
    subscriptionList.innerHTML = '';

    if (subscriptions.length === 0) {
        subscriptionList.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 2rem 0;">등록된 정산 항목이 없습니다.</p>';
        return;
    }

    subscriptions.forEach(sub => {
        const item = document.createElement('div');
        item.className = 'sub-item';
        
        item.innerHTML = `
            <div class="sub-header">
                <span class="sub-title">${sub.name}</span>
                <span class="sub-amount">${sub.splitAmount.toLocaleString()}원 / 인</span>
            </div>
            <div class="sub-details">
                <span>총액: ${sub.total.toLocaleString()}원 (${sub.people}명)</span>
                <span>채널: ${sub.channel}</span>
                <span>결제일: 매월 ${sub.paymentDate}일</span>
                <span>정산일: 매월 ${sub.settlementDate}일</span>
            </div>
            <div class="sub-actions">
                <label class="status-toggle">
                    <input type="checkbox" ${sub.isSettled ? 'checked' : ''} onchange="toggleSettlement('${sub.id}')">
                    <span>${sub.isSettled ? '정산 완료' : '미정산'}</span>
                </label>
                <button class="delete-btn" onclick="deleteSubscription('${sub.id}')">삭제</button>
            </div>
        `;
        subscriptionList.appendChild(item);
    });
}

function checkNotifications() {
    notificationArea.innerHTML = '';
    const today = new Date();
    const currentDay = today.getDate();

    subscriptions.forEach(sub => {
        // 정산 완료된 항목은 알림 스킵
        if (sub.isSettled) return;

        const targetDate = sub.settlementDate;
        const diff = currentDay - targetDate; // 양수면 정산일 지남, 음수면 정산일 전

        // D+-n일 범위 내인지 체크
        if (Math.abs(diff) <= sub.notifyDays) {
            let msg = '';
            if (diff === 0) msg = '오늘이 정산일입니다!';
            else if (diff < 0) msg = `정산일이 ${Math.abs(diff)}일 남았습니다.`;
            else msg = `정산일이 ${diff}일 지났습니다.`;

            const alertEl = document.createElement('div');
            alertEl.className = 'notification';
            alertEl.innerHTML = `
                <div>
                    <strong>[${sub.name}]</strong> ${msg} 
                    <br><small>설정된 채널(${sub.channel})을 통해 입금을 요청하세요.</small>
                </div>
                <button onclick="this.parentElement.remove()" style="background:transparent;border:none;color:white;cursor:pointer;">✕</button>
            `;
            notificationArea.appendChild(alertEl);
        }
    });
}

// 초기화
renderList();
checkNotifications();
