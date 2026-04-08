import type { ReactElement } from "react";
import { useEffect, useMemo, useState } from "react";

import { ClineChatModelSelector } from "@/components/detail-panels/cline-chat-model-selector";
import {
	buildClineAgentModelPickerOptions,
	formatClineSelectedModelButtonText,
} from "@/components/detail-panels/cline-model-picker-options";
import { isNativeClineAgentSelected } from "@/runtime/native-agent";
import { fetchClineProviderModels } from "@/runtime/runtime-config-query";
import type {
	RuntimeAgentId,
	RuntimeClineProviderModel,
	RuntimeClineProviderSettings,
	RuntimeClineReasoningEffort,
} from "@/runtime/types";

interface TaskCreateClineModelSectionProps {
	open: boolean;
	workspaceId: string | null;
	selectedAgentId: RuntimeAgentId | null;
	clineProviderSettings: RuntimeClineProviderSettings | null;
	clineProviderId: string;
	clineModelId: string;
	onClineModelIdChange: (value: string) => void;
	clineReasoningEffort: RuntimeClineReasoningEffort | "";
	onClineReasoningEffortChange: (value: RuntimeClineReasoningEffort | "") => void;
}

export function TaskCreateClineModelSection({
	open,
	workspaceId,
	selectedAgentId,
	clineProviderSettings,
	clineProviderId,
	clineModelId,
	onClineModelIdChange,
	clineReasoningEffort,
	onClineReasoningEffortChange,
}: TaskCreateClineModelSectionProps): ReactElement | null {
	const [providerModels, setProviderModels] = useState<RuntimeClineProviderModel[]>([]);
	const [isLoadingProviderModels, setIsLoadingProviderModels] = useState(false);

	const effectiveProviderId = clineProviderId.trim();
	const shouldShow = open && isNativeClineAgentSelected(selectedAgentId) && effectiveProviderId.length > 0;

	useEffect(() => {
		if (!shouldShow || !workspaceId) {
			setProviderModels([]);
			setIsLoadingProviderModels(false);
			return;
		}

		let disposed = false;
		setIsLoadingProviderModels(true);
		void fetchClineProviderModels(workspaceId, effectiveProviderId)
			.then((models) => {
				if (!disposed) {
					setProviderModels(models);
				}
			})
			.catch(() => {
				if (!disposed) {
					setProviderModels([]);
				}
			})
			.finally(() => {
				if (!disposed) {
					setIsLoadingProviderModels(false);
				}
			});

		return () => {
			disposed = true;
		};
	}, [effectiveProviderId, shouldShow, workspaceId]);

	const modelPickerOptions = useMemo(
		() => buildClineAgentModelPickerOptions(effectiveProviderId, providerModels),
		[effectiveProviderId, providerModels],
	);
	const selectedModel = useMemo(
		() => providerModels.find((model) => model.id === clineModelId) ?? null,
		[clineModelId, providerModels],
	);
	const reasoningEnabledModelIds = useMemo(
		() => providerModels.filter((model) => model.supportsReasoningEffort).map((model) => model.id),
		[providerModels],
	);
	const selectedModelSupportsReasoningEffort = selectedModel?.supportsReasoningEffort === true;
	const selectedModelButtonText = useMemo(() => {
		if (isLoadingProviderModels) {
			return "Loading models...";
		}
		const selectedOption = modelPickerOptions.options.find((option) => option.value === clineModelId);
		const selectedModelName = selectedOption?.label ?? (clineModelId.trim() || "Select model");
		return formatClineSelectedModelButtonText({
			modelName: selectedModelName,
			reasoningEffort: clineReasoningEffort,
			showReasoningEffort: selectedModelSupportsReasoningEffort,
		});
	}, [
		clineModelId,
		clineReasoningEffort,
		isLoadingProviderModels,
		modelPickerOptions.options,
		selectedModelSupportsReasoningEffort,
	]);

	if (!shouldShow) {
		return null;
	}

	return (
		<div>
			<div className="flex items-center justify-between gap-3">
				<div>
					<span className="text-[11px] text-text-secondary block">Task model</span>
					<span className="text-[11px] text-text-tertiary">
						Provider: {clineProviderSettings?.providerId ?? effectiveProviderId}
					</span>
				</div>
				<ClineChatModelSelector
					modelOptions={modelPickerOptions.options}
					recommendedModelIds={modelPickerOptions.recommendedModelIds}
					pinSelectedModelToTop={modelPickerOptions.shouldPinSelectedModelToTop}
					selectedModelId={clineModelId}
					selectedModelButtonText={selectedModelButtonText}
					onSelectModel={onClineModelIdChange}
					reasoningEnabledModelIds={reasoningEnabledModelIds}
					selectedReasoningEffort={clineReasoningEffort}
					onSelectReasoningEffort={onClineReasoningEffortChange}
					isModelLoading={isLoadingProviderModels}
				/>
			</div>
			<p className="mt-1 text-[11px] text-text-tertiary">
				This override is used when this task starts with the Cline agent.
			</p>
		</div>
	);
}
