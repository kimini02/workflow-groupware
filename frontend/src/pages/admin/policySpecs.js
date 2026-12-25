/**
 * 칸 설명. type: seg(여러 개 중 하나) · select(목록) · lock(바꿀 수 없는 규칙 안내)
 * 값은 서버가 돌려준 settings[key] 와 options 의 value 로 맞춰 봅니다.
 */
export const TAB_SPECS = {
  pay: {
    slug: 'pay',
    fields: [
      {
        key: 'monthlyHours',
        label: '통상시급 기준',
        type: 'select',
        options: [
          [209, '월 209시간'],
          [200, '월 200시간'],
          [174, '월 174시간'],
        ],
        suffix: '으로 나눠 통상시급을 계산',
        hint: '월 기본급 ÷ 기준 시간 = 통상시급. 연장·야간·휴일 수당의 바탕이 됩니다.',
      },
      {
        key: 'unit',
        label: '수당 계산 단위',
        type: 'seg',
        options: [
          [1, '1분'],
          [10, '10분'],
          [30, '30분'],
        ],
        hint: '단위보다 짧은 시간은 버립니다.',
      },
      {
        type: 'lock',
        label: '가산율',
        text: '연장·야간 근무는 시급의 1.5배(야간은 0.5배 추가)로 계산합니다. 법정 기준이라 변경할 수 없습니다.',
      },
      {
        key: 'holidayOver8',
        label: '휴일 8시간 초과',
        type: 'seg',
        options: [
          ['ON', '2배로 계산'],
          ['OFF', '1.5배로 계산'],
        ],
        hint: '휴일에 8시간을 넘겨 일한 시간의 가산율입니다.',
      },
      {
        key: 'payDay',
        label: '지급일',
        type: 'select',
        options: [
          [10, '매월 10일'],
          [20, '매월 20일'],
          [25, '매월 25일'],
        ],
        suffix: '에 전월 수당 지급',
      },
    ],
  },
  field: {
    slug: 'field',
    fields: [
      {
        key: 'fieldClockIn',
        label: '외근 출근 인정',
        type: 'seg',
        options: [
          ['AUTO', '승인되면 자동 인정'],
          ['SELF', '현장에서 직접 기록'],
        ],
        hint: '외근 신청이 승인된 날 출퇴근을 어떻게 기록할지 정합니다.',
      },
      {
        key: 'tripHours',
        label: '출장 하루 인정 시간',
        type: 'select',
        options: [
          [8, '8시간'],
          [0, '실제 근무 시간'],
        ],
        hint: '출장 중에는 이 시간을 일한 것으로 계산합니다.',
      },
      {
        key: 'remote',
        label: '재택근무',
        type: 'seg',
        options: [
          ['ALLOW', '사용'],
          ['DENY', '사용 안 함'],
        ],
      },
      {
        key: 'remoteWeekly',
        label: '재택 한도',
        type: 'select',
        options: [
          [1, '주 1회'],
          [2, '주 2회'],
          [3, '주 3회'],
          [0, '제한 없음'],
        ],
        suffix: '까지 신청 가능',
      },
      {
        key: 'remoteClock',
        label: '재택 출퇴근 인정',
        type: 'seg',
        options: [
          ['AUTO', '승인되면 자동 인정'],
          ['SELF', '직접 기록'],
        ],
      },
    ],
  },
  leave: {
    slug: 'leave',
    fields: [
      {
        key: 'basis',
        label: '연차 부여 기준',
        type: 'seg',
        options: [
          ['HIRE', '입사일 기준'],
          ['FISCAL', '회계연도 기준(1월 1일)'],
        ],
        hint: '바꿔도 이미 부여된 연차는 그대로입니다.',
      },
      {
        key: 'halfDay',
        label: '반차',
        type: 'seg',
        options: [
          ['ALLOW', '오전·오후 반차 사용'],
          ['DENY', '사용 안 함'],
        ],
      },
      {
        key: 'carryDays',
        label: '미사용 연차 이월',
        type: 'select',
        options: [
          [0, '이월 안 함'],
          [5, '최대 5일'],
          [10, '최대 10일'],
          [15, '최대 15일'],
        ],
        suffix: '까지 다음 해로 넘김',
      },
      {
        key: 'alertMonths',
        label: '사용 촉진 알림',
        type: 'select',
        options: [
          [6, '소멸 6개월 전'],
          [3, '소멸 3개월 전'],
          [0, '알리지 않음'],
        ],
        suffix: '에 본인과 부서장에게 알림',
      },
      {
        type: 'lock',
        label: '병가·경조휴가',
        text: '증빙 서류를 결재 양식에 첨부해야 합니다. 연차에서 빼지 않습니다.',
      },
    ],
  },
  close: {
    slug: 'close',
    fields: [
      {
        key: 'closeDay',
        label: '마감일',
        type: 'select',
        options: [
          [3, '매월 3일'],
          [5, '매월 5일'],
          [10, '매월 10일'],
        ],
        suffix: '에 전월 근태를 마감',
      },
      {
        type: 'lock',
        label: '마감 전 확인',
        text: '연장근무 인정 여부가 정해지지 않은 건이 있으면 마감할 수 없습니다. 자동으로 제외하지 않습니다.',
      },
      {
        key: 'reopen',
        label: '마감 후 정정',
        type: 'seg',
        options: [
          ['DENY', '정정 불가'],
          ['HR', '인사팀이 다시 열기'],
        ],
        hint: '다시 열면 해당 달 수당이 다시 계산됩니다.',
      },
      {
        key: 'remindDays',
        label: '마감 알림',
        type: 'select',
        options: [
          [3, '3일 전'],
          [1, '1일 전'],
          [0, '마감일 당일'],
        ],
        suffix: '에 인사팀에 알림',
      },
    ],
  },
};
