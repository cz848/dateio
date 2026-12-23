/**
 * 统一处理日期或格式化输出
 * Author: Tyler.Chao
 * github: https://github.com/cz848/dateio#get
 */

const zeroFill = (number, length = 2) => `00000${number}`.slice(-length);
const yearSlash = date => date.replace(/^\d{4}$/, '$&/');
const formatsRegExp = /\[([^\]]*)\]|MS|ms|[YMDWHISAUZymdwhisau]/g;
const getUnitRegExp = /^(?:MS|ms|[YMDWHISAUZymdwhisau])$/;
// 取值方法与 get() 中的单位和补零宽度按下标对应。
const dateFields = 'FullYear Month Date Day Hours Minutes Seconds Hours TimezoneOffset Milliseconds'.split(' ');

/* eslint-disable no-param-reassign */
class DateIO {
  // 转换为可识别的日期格式
  constructor(input) {
    if (typeof input === 'string' && !/T./i.test(input)) input = yearSlash(input).replace(/-/g, '/');
    else if (Array.isArray(input)) input = new Date(yearSlash(input.slice(0, 3).join('/'))).setHours(...input.slice(3), 0);
    this.$date = new Date(input ?? Date.now());
  }

  // 获取不同格式的日期，每个unit对应一种格式
  get(unit) {
    const date = this.$date;
    const token = String(unit);
    if (!getUnitRegExp.test(token) || isNaN(date)) return undefined;

    const upper = token.toUpperCase();
    const field = 'YMDWHISAZMS'.indexOf(upper);
    // 通过校验的单位中，只有 U 和 u 不在字段表里。
    if (field < 0) return token === 'U' ? Math.round(date / 1e3) : +date;

    // eslint-disable-next-line prefer-template
    const value = date['get' + dateFields[field]]() + (field === 1);
    if (field === 8) {
      // eslint-disable-next-line prefer-template
      return (value > 0 ? '-' : '+') + zeroFill(Math.abs(value / 60 | 0)) + ':' + zeroFill(Math.abs(value % 60));
    }
    if (field === 7) return ['凌晨', '上午', '下午', '晚上'][value / 6 | 0];
    if (token !== upper) return value;
    if (field === 3) return '日一二三四五六'[value];
    // 原生 Date 的年份在 32 位有符号整数范围内，负年份转无符号后大于 9999。
    if (!field && (value >>> 0) >= 1e4) return (value < 0 ? '-' : '+') + zeroFill(Math.abs(value), 6);
    // Y 和 MS 使用单独的宽度，其余字段沿用默认的两位。
    return zeroFill(value, ({ 0: 4, 9: 3 })[field]);
  }

  // 利用格式化串格式化日期
  format(formats) {
    return isNaN(this) ? '' : String(formats || 'Y-M-D H:I:S').replace(
      formatsRegExp,
      (unit, literal) => (literal ?? this.get(unit)),
    );
  }

  toString() {
    return this.$date.toString();
  }

  valueOf() {
    return +this.$date;
  }

  // 本地时间相对 UTC 的偏移分钟数，东区为正
  utcOffset() {
    return -Math.round(this.$date.getTimezoneOffset());
  }

  // 转换为原生 Date 对象
  toDate() {
    return new Date(+this);
  }

  toISOString() {
    return this.$date.toISOString();
  }
}

const dateio = input => new DateIO(input);

dateio.prototype = DateIO.prototype;
// 用Unix秒时间戳设置时间
dateio.U = input => dateio(input * 1e3);

export default dateio;
