<template>
  <svg
    :viewBox="`0 0 ${props.width} ${props.height}`"
    xmlns="http://www.w3.org/2000/svg"
    :height="props.height"
    :width="props.width"
  >
    <!-- Baseline -->
    <line
      :x1="startX"
      :y1="centerY"
      :x2="endX"
      :y2="centerY"
      :stroke="baselineColorInternal"
      :stroke-width="baselineStrokeWidthInternal"
    />

    <!-- Bottom Curve (Overall Target) -->
    <path
      :d="bottomCurvePathInternal"
      :stroke="targetCurveColorInternal"
      :stroke-width="curveStrokeWidthInternal"
      fill="none"
      stroke-linecap="round"
    />

    <!-- Top Curve Part 1: Driven (Status Color) -->
    <path
      :d="topDrivenCurvePathInternal"
      :stroke="drivenCurveColorInternal"
      :stroke-width="drivenStrokeWidthInternal"
      fill="none"
      stroke-linecap="round"
    />

    <!-- Top Curve Part 2: Remaining in Cycle (Red) -->
    <path
      :d="topRemainingCurvePathInternal"
      :stroke="remainingCurveColorInternal"
      :stroke-width="curveStrokeWidthInternal"
      fill="none"
      stroke-linecap="round"
    />

    <!-- Text Labels -->
    <text
      v-if="drivenLabelText"
      :x="drivenLabelPos.x"
      :y="drivenLabelPos.y"
      :font-size="labelFontSizePixels"
      :fill="labelColorInternal"
      text-anchor="middle"
      dominant-baseline="alphabetic"
    >
      {{ drivenLabelText }}
    </text>

    <text
      v-if="overallTargetLabelText"
      :x="overallTargetLabelPos.x"
      :y="overallTargetLabelPos.y"
      :font-size="labelFontSizePixels"
      :fill="labelColorInternal"
      text-anchor="middle"
      dominant-baseline="hanging"
    >
      {{ overallTargetLabelText }}
    </text>

    <text
      v-if="cycleText"
      :x="cycleLabelPos.x"
      :y="cycleLabelPos.y"
      :font-size="labelFontSizePixels"
      :fill="labelColorInternal"
      text-anchor="middle"
      dominant-baseline="alphabetic"
    >
      {{ cycleText }}
    </text>
    <text
      v-if="remainingToOverallTargetText"
      :x="remainingLabelPos.x"
      :y="remainingLabelPos.y"
      :font-size="labelFontSizePixels"
      :fill="labelColorInternal"
      text-anchor="middle"
      dominant-baseline="alphabetic"
    >
      {{ remainingToOverallTargetText }}
    </text>
  </svg>
</template>

<script setup>
import { computed, watchEffect } from "vue";

// eslint-disable-next-line no-undef
const props = defineProps({
  isMileageType: { type: Boolean, required: true },
  currentValue: { type: Number, required: true },
  targetValue: { type: Number, default: null },
  overallTargetMileage: { type: Number, default: null },
  targetDate: { type: String, default: null },
  cycleValue: { type: Number, required: true },
  lastMaintenanceDate: { type: String, default: null },
  unit: { type: String, required: true },
  statusColor: { type: String, default: "grey" },
  width: { type: Number, default: 300 },
  height: { type: Number, default: 70 },
});

// Renamed internal constants to avoid any potential global conflicts or linter confusion
const baselineColorInternal = "#E0E0E0";
const baselineStrokeWidthInternal = 1;
const targetCurveColorInternal = "#FFCA28";
const remainingCurveColorInternal = "#EF5350";
const curveStrokeWidthInternal = 2.2;
const drivenStrokeWidthInternal = 2.8;
const labelColorInternal = "#212121";

const labelFontSizeInternal = computed(() =>
  Math.min(10, Math.max(8, Math.round(props.height / 7.5))),
);
const labelFontSizePixels = computed(() => `${labelFontSizeInternal.value}px`); // For use in template
const curveAmplitudeInternal = computed(() => props.height * 0.2);
const labelPaddingInternal = computed(() => labelFontSizeInternal.value * 0.3);
const verticalLabelOffsetInternal = computed(
  () => labelFontSizeInternal.value * 0.4 + labelPaddingInternal.value,
);

const startX = drivenStrokeWidthInternal / 2;
const endX = computed(() => props.width - drivenStrokeWidthInternal / 2);
const centerY = computed(() => props.height / 2);

const topCurvePeakY_Path = computed(
  () => centerY.value - curveAmplitudeInternal.value,
);
const bottomCurvePeakY_Path = computed(
  () => centerY.value + curveAmplitudeInternal.value,
);

const drivenInCycle = computed(() => {
  if (!props.isMileageType) {
    // Date Type - assuming this logic is okay for now
    if (props.lastMaintenanceDate) {
      try {
        const last = new Date(props.lastMaintenanceDate);
        const now = new Date();
        last.setHours(0, 0, 0, 0);
        now.setHours(0, 0, 0, 0);
        return Math.max(
          0,
          Math.round((now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24)),
        );
      } catch (e) {
        console.error("[VISUALIZER] Error calculating driven days:", e);
        return 0;
      }
    }
    return 0;
  }

  // Mileage Type
  const currentMileage = props.currentValue;
  const cycleLength = props.cycleValue;
  // const endOfCycleTargetMileage = props.targetValue; // We might ignore this for drivenInCycle if it causes confusion

  if (cycleLength <= 0) return 0;

  // Regardless of endOfCycleTargetMileage, let's calculate driven part within a repeating cycle of cycleLength
  if (currentMileage === 0) return 0;
  const remainder = currentMileage % cycleLength;

  // If currentMileage is an exact multiple of cycleLength (and > 0), it means one full segment is completed.
  // In this case, drivenInCycle should be cycleLength, not 0, to show 100% progress for that segment.
  if (remainder === 0 && currentMileage > 0) {
    return cycleLength;
  }
  return remainder;
});

// Actual progress ratio NOW BASED ON OVERALL TARGET
const actualProgressRatio = computed(() => {
  let ratio = 0;

  if (props.isMileageType) {
    if (props.overallTargetMileage !== null && props.overallTargetMileage > 0) {
      ratio = props.currentValue / props.overallTargetMileage;
    } else {
      ratio = 0;
    }
  } else {
    // 添加日期类型的进度计算逻辑
    if (props.lastMaintenanceDate && props.cycleValue > 0) {
      try {
        const last = new Date(props.lastMaintenanceDate);
        if (!isNaN(last.getTime())) {
          const now = new Date();
          last.setHours(0, 0, 0, 0);
          now.setHours(0, 0, 0, 0);
          const daysPassed = Math.max(
            0,
            Math.round(
              (now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24),
            ),
          );
          ratio = daysPassed / props.cycleValue;
        }
      } catch (e) {
        console.error("[VISUALIZER] Error calculating date progress ratio:", e);
      }
    }
  }

  const clampedRatio = Math.max(0.0, Math.min(1.0, ratio));
  return clampedRatio;
});

// Visual progress ratio, clamped to ensure minimum visibility
const minVisualPercentage = 0.1; // Minimum 10% visual length for each segment
const visualProgressRatio = computed(() => {
  const actual = actualProgressRatio.value;

  // Handle exact 0 case first
  if (actual <= 0) return 0;

  // If actual is effectively 1 or more, clamp it just below 1 to show min red
  // Ensure that if it's truly >= 1, we use the upper clamp.
  // Also apply clamp if it's very close to 1 ( > 1 - minVisualPercentage)
  if (actual >= 1 || actual > 1 - minVisualPercentage) {
    // Unless minVisualPercentage itself is 0, clamp just below 1
    return minVisualPercentage > 0 ? 1 - minVisualPercentage : 1;
  }

  // Apply minimum visual percentage for the green part if actual is very small
  if (actual < minVisualPercentage) {
    return minVisualPercentage;
  }

  // Otherwise, use the actual ratio
  return actual;
});

// progressX now uses the visually adjusted ratio
const progressX = computed(
  () => startX + (endX.value - startX) * visualProgressRatio.value,
);

// watchEffect(() => {
//   const greenSegmentLength = progressX.value - startX;
//   const redSegmentLength = endX.value - progressX.value;
// });

const bottomCurvePathInternal = computed(() => {
  const controlX = startX + (endX.value - startX) / 2;
  const controlY = bottomCurvePeakY_Path.value;
  return `M ${startX},${centerY.value} Q ${controlX},${controlY} ${endX.value},${centerY.value}`;
});

const topDrivenCurvePathInternal = computed(() => {
  if (progressX.value <= startX + 0.5)
    return `M ${startX},${centerY.value} L ${startX},${centerY.value}`;
  const controlX = startX + (progressX.value - startX) / 2;
  const controlY = topCurvePeakY_Path.value;
  return `M ${startX},${centerY.value} Q ${controlX},${controlY} ${progressX.value},${centerY.value}`;
});

const topRemainingCurvePathInternal = computed(() => {
  if (progressX.value >= endX.value - 0.5)
    return `M ${endX.value},${centerY.value} L ${endX.value},${centerY.value}`;
  const controlX = progressX.value + (endX.value - progressX.value) / 2;
  const controlY = topCurvePeakY_Path.value;
  return `M ${progressX.value},${centerY.value} Q ${controlX},${controlY} ${endX.value},${centerY.value}`;
});

const drivenLabelText = computed(() => {
  if (props.isMileageType) {
    return `行驶里程: ${props.currentValue.toFixed(0)} ${props.unit}`;
  } else {
    return `已用天数: ${drivenInCycle.value.toFixed(0)} 天`;
  }
});

const overallTargetLabelText = computed(() => {
  if (props.isMileageType && props.overallTargetMileage !== null) {
    return `总目标: ${props.overallTargetMileage.toFixed(0)} ${props.unit}`;
  } else if (!props.isMileageType && props.targetDate) {
    try {
      const checkDate = new Date(props.targetDate);
      if (isNaN(checkDate.getTime())) {
        console.error(
          "[VISUALIZER] Invalid props.targetDate for overallTargetLabelText:",
          props.targetDate,
        );
        return "";
      }
      if (props.targetDate.includes("T")) {
        return `目标日期: ${props.targetDate.split("T")[0]}`;
      }
      return `目标日期: ${props.targetDate}`;
    } catch (e) {
      console.error(
        "[VISUALIZER] Error processing props.targetDate for overallTargetLabelText:",
        e,
      );
      return "";
    }
  }
  return "";
});

const cycleText = computed(() => {
  if (props.cycleValue <= 0 && props.isMileageType) return "";
  if (!props.isMileageType && props.cycleValue <= 0) return "";
  return `保养周期: ${props.cycleValue.toFixed(0)} ${
    props.isMileageType ? props.unit : "天"
  }`;
});

const remainingToOverallTargetText = computed(() => {
  if (props.isMileageType) {
    if (
      props.overallTargetMileage === null ||
      props.overallTargetMileage <= 0
    ) {
      return ""; // Cannot calculate remaining without a valid overall mileage target
    }
    const unitSuffix = props.unit;
    // Remaining is Overall Target - Current Vehicle Mileage
    const calculatedRemaining = props.overallTargetMileage - props.currentValue;
    let remainingDisplay;
    if (calculatedRemaining <= 0) {
      // Use <= 0 for exact match or overshoot
      remainingDisplay = `已达标或超出`;
    } else {
      remainingDisplay = `${calculatedRemaining.toFixed(0)} ${unitSuffix}`;
    }
    return `剩余: ${remainingDisplay}`;
  } else {
    // 日期类型的剩余天数显示 - 修改后的逻辑
    if (props.targetDate) {
      // 使用 props.targetDate (即 component.target_maintenance_date)
      try {
        const target = new Date(props.targetDate);
        // 确保在比较前，目标日期字符串是有效的
        if (isNaN(target.getTime())) {
          console.error(
            "[VISUALIZER] Invalid props.targetDate for calculating remaining days:",
            props.targetDate,
          );
          return ""; // 如果目标日期无效，则不显示
        }
        const now = new Date();

        // 将日期的时间部分设置为午夜，以确保天数差异计算准确
        target.setHours(0, 0, 0, 0);
        now.setHours(0, 0, 0, 0);

        const remainingDays = Math.round(
          (target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
        );

        let remainingDisplay;
        if (remainingDays < 0) {
          remainingDisplay = `已超期 ${-remainingDays} 天`;
        } else if (remainingDays === 0) {
          remainingDisplay = "今日到期";
        } else {
          remainingDisplay = `${remainingDays} 天`;
        }
        return `剩余: ${remainingDisplay}`;
      } catch (e) {
        console.error("Error calculating remaining days from targetDate:", e);
        return ""; // 计算出错则不显示
      }
    }
    return ""; // 如果没有 props.targetDate (目标日期)，则不显示
  }
});

const drivenLabelPos = computed(() => ({
  x:
    startX +
    Math.max(
      labelFontSizeInternal.value * 2.5,
      (progressX.value - startX) * 0.5,
    ),
  y: topCurvePeakY_Path.value - verticalLabelOffsetInternal.value,
}));

const overallTargetLabelPos = computed(() => ({
  x: startX + (endX.value - startX) / 2,
  y:
    bottomCurvePeakY_Path.value +
    verticalLabelOffsetInternal.value +
    labelFontSizeInternal.value,
}));

// Define X and base Y for cycle and remaining text
const baseCycleRemainingX = computed(
  () =>
    endX.value -
    Math.max(
      labelFontSizeInternal.value * 5,
      (endX.value - progressX.value) * 0.5,
    ),
);
const baseCycleRemainingY = computed(
  () => topCurvePeakY_Path.value - verticalLabelOffsetInternal.value,
);

const cycleLabelPos = computed(() => ({
  x: baseCycleRemainingX.value,
  y: baseCycleRemainingY.value,
}));

const remainingLabelPos = computed(() => ({
  x: baseCycleRemainingX.value,
  y: baseCycleRemainingY.value + labelFontSizeInternal.value * 1.2, // 1.2 factor for line spacing
}));

watchEffect(() => {
  console.log("[VISUALIZER] Labels & Positions:", {
    drivenLabel: drivenLabelText.value,
    drivenPos: drivenLabelPos.value,
    overallTargetLabel: overallTargetLabelText.value,
    overallPos: overallTargetLabelPos.value,
    cycleLabel: cycleText.value,
    cyclePos: cycleLabelPos.value,
    remainingLabel: remainingToOverallTargetText.value,
    remainingPos: remainingLabelPos.value,
    progressX: progressX.value,
    width: props.width,
  });
});

const drivenCurveColorInternal = computed(() => {
  switch (props.statusColor) {
    case "green":
      return "#66BB6A";
    case "orange":
      return "#FFA726";
    case "red":
      return "#EF5350";
    default:
      return "#BDBDBD";
  }
});
</script>

<style scoped>
svg {
  display: block;
  width: 100%;
  overflow: visible;
}
</style>
