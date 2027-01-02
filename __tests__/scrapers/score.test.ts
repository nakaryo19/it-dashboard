import { toScore } from "@/lib/scrapers/score";

test.each([0, 1, 1564])("0以上の整数 %p は単位と組で返す", (value) => {
  expect(toScore(value, "LIKES")).toEqual({ value, unit: "LIKES" });
});

test.each([undefined, null, -1, 1.5, NaN, Infinity, "12"])(
  "%p は「なし」にする",
  (value) => {
    expect(toScore(value, "LIKES")).toBeUndefined();
  }
);
