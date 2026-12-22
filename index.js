/* eslint-disable no-param-reassign */
/**
 * 统一处理日期或格式化输出
 * Author: Tyler.Chao
 * github: https://github.com/cz848/dateio
 */

// 位数不够前补0，为了更好的兼容，用slice替代padStart
const zeroFill = (number, targetLength) => `00${number}`.slice(-targetLength || -2);

// 值是否定义
const isDefined = value => value != null;

// 匹配不同方法的正则
const formatsRegExp = /\[([^\]]*)\]|MS|ms|[YMDWHISAUZymdwhisau]/g;
const getUnitRegExp = /^(?:MS|ms|[YMDWHISAUZymdwhisau])$/;
const setUnitRegExp = /^(?:ms|[Uymdwhisu])$/;
const addUnitRegExp = /^([+-]?(?:\d*\.)?\d+)(ms|[ymdwhis])?$/;
// 每个时间单位对应的毫秒数或月数
const unitStep = {
  ms: 1,
  s: 1e3,
  i: 6e4,
  h: 36e5,
  d: 864e5,
  w: 864e5 * 7,
  m: 1,
  y: 12,
};
// 语言包
let I18N = {
  weekdays: ['日', '一', '二', '三', '四', '五', '六'],
  // 默认四个时段，可根据需要增减
  meridiem: ['凌晨', '上午', '下午', '晚上'],
};

// 设置语言包
const locale = config => {
  I18N = { ...I18N, ...config };
  return I18N;
};

// from moment.js in order to keep the same result
const monthDiff = (a, b) => {
  if (a.d() < b.d()) return -monthDiff(b, a);
  const wholeMonthDiff = (b.y() - a.y()) * 12 + (b.m() - a.m());
  const anchor = a.clone().add(wholeMonthDiff, 'm');
  const anchor2 = a.clone().add(wholeMonthDiff + (b > anchor ? 1 : -1), 'm');
  return -(wholeMonthDiff + (b - anchor) / Math.abs(anchor2 - anchor)) || 0;
};

// 转换为可识别的日期格式
const toDate = input => {
  if (!isDefined(input)) return new Date();
  if (typeof input === 'string' && !/T.+(?:Z$)?/i.test(input)) input = input.replace(/^(\d{4})$/, '$1/').replace(/-/g, '/');
  else if (Array.isArray(input)) input = new Date(input.slice(0, 3).join('/')).setHours(...input.slice(3), 0);
  return new Date(input);
};

// 调用Date内部的get/set方法
const get = (that, type) => that.$date[`get${type}`]() + (type === 'Month');
const set = (that, type, input) => {
  // 输入为非数字直接返回此对象
  // eslint-disable-next-line no-restricted-globals
  if (input.some(isNaN)) return that;
  // 处理原生月份的偏移量
  if (type === 'FullYear' && input.length > 1) input[1] -= 1;
  else if (type === 'Month') input[0] -= 1;
  // 得到最终结果
  if (type === 'Day') that.add(input[0] - get(that, type), 'd');
  else that.$date[`set${type}`](...input);
  // 修正计算月份的误差，同步moment.js
  if (type === 'Month' && input.length === 1 && get(that, type) > (input[0] % 12) + (input[0] < 0 ? 13 : 1)) {
    that.add(`-${that.d()}d`);
  }
  return that;
};
const gs = (that, type, input) => {
  const value = input.filter(isDefined);
  return value.length ? set(that, type, value) : get(that, type);
};

class DateIO {
  constructor(input) {
    this.I18N = locale();
    this.init(input);
  }

  init(input) {
    this.$date = toDate(input);
    return this;
  }

  // 年
  // 100...2020
  y(y, m, d) {
    return gs(this, 'FullYear', [y, m, d]);
  }

  // 年 (4位)
  // 0100...2020
  Y() {
    return zeroFill(this.y(), 4);
  }

  // 加偏移后的月
  // 1...12
  m(m, d) {
    return gs(this, 'Month', [m, d]);
  }

  // 月 (前导0)
  // 01...12
  M() {
    return zeroFill(this.m());
  }

  // 日
  // 1...31
  d(d) {
    return gs(this, 'Date', [d]);
  }

  // 日 (前导0)
  // 01...31
  D() {
    return zeroFill(this.d());
  }

  // 周几
  // 0...6
  w(w) {
    return gs(this, 'Day', [w]);
  }

  // 周几
  // 本地化后的星期x
  W() {
    return this.I18N.weekdays[this.w()];
  }

  // 24小时制
  // 0...23
  h(h, i, s, ms) {
    return gs(this, 'Hours', [h, i, s, ms]);
  }

  // 24小时制 (前导0)
  // 00...23
  H() {
    return zeroFill(this.h());
  }

  // 分
  // 0...59
  i(i, s, ms) {
    return gs(this, 'Minutes', [i, s, ms]);
  }

  // 分 (前导0)
  // 00...59
  I() {
    return zeroFill(this.i());
  }

  // 秒
  // 0...59
  s(s, ms) {
    return gs(this, 'Seconds', [s, ms]);
  }

  // 秒 (前导0)
  // 00...59
  S() {
    return zeroFill(this.s());
  }

  // 毫秒数
  // 0...999
  ms(ms) {
    return gs(this, 'Milliseconds', [ms]);
  }

  MS() {
    return zeroFill(this.ms(), 3);
  }

  // 时间段
  a() {
    const { meridiem } = this.I18N;
    if (typeof meridiem === 'function') return meridiem(this.h(), this.i());
    return meridiem[Math.floor((this.h() / 24) * meridiem.length)];
  }

  // 时间段
  A() {
    return this.a().toUpperCase();
  }

  // UTC 偏移量 (分钟)
  // 数值，东区为正、西区为负，如 UTC+08:00 为 480
  utcOffset() {
    return -Math.round(this.$date.getTimezoneOffset());
  }

  // UTC 偏移量 (字符串)
  // 格式为 ±HH:mm，如 UTC+08:00 为 '+08:00'
  Z() {
    const offset = this.utcOffset();
    const absOffset = Math.abs(offset);
    return `${offset < 0 ? '-' : '+'}${zeroFill(absOffset / 60 | 0)}:${zeroFill(absOffset % 60)}`;
  }

  // unix 偏移量 (毫秒)
  // 0...1571136267050
  u(u) {
    return isDefined(u) ? this.init(u) : +this;
  }

  // Unix 时间戳 (秒)
  // 0...1542759768
  U(U) {
    return isDefined(U) ? this.init(U * 1e3) : Math.round(this / 1e3);
  }

  // 获取以上格式的日期，每个unit对应其中一种格式
  get(unit) {
    return getUnitRegExp.test(unit) ? this[unit]() : null;
  }

  // 设置以上格式的日期
  set(unit, a, b, c, d) {
    return setUnitRegExp.test(unit) ? this[unit](a, b, c, d) : this;
  }

  toDate() {
    return new Date(+this);
  }

  toISOString() {
    return this.$date.toISOString();
  }

  toJSON() {
    return this.$date.toJSON();
  }

  toString() {
    return this.$date.toString();
  }

  valueOf() {
    return +this.$date;
  }

  clone() {
    return new DateIO(+this);
  }

  // 利用格式化串格式化日期
  // 方括号内的内容按字面量输出，不解析为占位符
  format(formats) {
    return String(formats || 'Y-M-D H:I:S').replace(
      formatsRegExp,
      (unit, literal) => (isDefined(literal) ? literal : this[unit]()),
    );
  }

  // 开始于，默认ms
  startOf(unit, isEndOf) {
    let formats = 'y m d h i s';
    formats = formats.slice(0, formats.indexOf(unit === 'w' ? 'd' : unit) + 1);
    if (!formats) return this;
    if (unit === 'w') this.w(isEndOf ? 6 : 0);
    const dates = this.format(formats).split(' ');
    // 分别对应年/月/日/时/分/秒/毫秒
    const starts = [1, 1];
    const ends = [0, 12, 31, 23, 59, 59, 999];
    if (unit === 'm') ends[2] = this.daysInMonth();
    const input = isEndOf ? ends : starts;
    return this.init(dates.concat(input.slice(dates.length)));
  }

  // 结束于，默认ms
  endOf(unit) {
    return this.startOf(unit, true);
  }

  // 返回两个日期的差值，精确到毫秒
  // unit: ms: milliseconds(default)|s: seconds|i: minutes|h: hours|d: days|w: weeks|m: months|y: years
  // isFloat: 是否返回小数
  diff(input, unit, isFloat = false) {
    const that = new DateIO(input);
    let diff = this - that;
    if (/^[ym]$/.test(unit)) diff = monthDiff(this, that) / unitStep[unit];
    else diff /= unitStep[unit] || 1;

    return isFloat ? diff : Math.trunc(diff);
  }

  // 对日期进行+-运算，默认精确到毫秒，可传小数
  // input: '7d', '-1m', '10y', '5.5h'等或数字。
  // unit: 'y', 'm', 'd', 'w', 'h', 'i', 's', 'ms'。
  add(input, unit) {
    const pattern = String(input).match(addUnitRegExp);
    if (!pattern) return this;

    const [, addend, u = unit || 'ms'] = pattern;
    // 年月转化为月，并四舍五入
    if (/^[ym]$/.test(u)) return this.m(this.m() + +(addend * unitStep[u]).toFixed(0));
    return this.init(addend * (unitStep[u] || 0) + this);
  }

  subtract(input, unit) {
    return this.add(`-${input}`, unit);
  }

  // 是否为闰年
  isLeapYear() {
    const y = this.y();
    return y % (y % 100 ? 4 : 400) === 0;
  }

  // 获取某月有多少天
  daysInMonth() {
    return this.clone().m(this.m() + 1, 0).d();
  }

  // 获取当前日期是当年的第几天
  // 或者设置日期为当年的第几天
  dayOfYear(number) {
    if (!isDefined(number)) return this.diff(`${this.y()}/1/1`, 'd') + 1;
    // eslint-disable-next-line no-restricted-globals
    return isNaN(number) ? this : this.m(1, +number);
  }

  // 比较两个日期是否具有相同的年/月/日/周/时/分/秒，默认精确比较到毫秒
  isSame(input, unit) {
    return +this.clone().startOf(unit) === +new DateIO(input).startOf(unit);
  }
}

const dateio = input => new DateIO(input);

dateio.prototype = DateIO.prototype;
// 方便设置语言包
dateio.locale = locale;
// 用Unix秒时间戳设置时间
dateio.U = input => dateio(input * 1e3);

export default dateio;
