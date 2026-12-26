import {runStartupGroup} from './app/startup-plan';
/* V20.5.5 · typed volleyball-domain library, with a read-only live consumer. */
import {mountDomainDiagnostic,inspectMatchDomain} from './diagnostics/domain-runtime';
import {mountShadowPanel} from './diagnostics/domain-shadow-runtime';
import {mountCommittedPanel} from './diagnostics/domain-committed-runtime';
import {mountGrammarPanel} from './diagnostics/domain-grammar-runtime';
import {mountObservablePanel} from './state/runtime';
import {createObservableMatchStore,projectObservableMatch} from './state/match-observable';
import {inspectLiveSetStatistics} from './features/analytics/live-statistics';
import {mountLiveStatisticsPanel} from './features/analytics/live-statistics-runtime';
import {inspectPlayerBoxscore} from './features/players/player-boxscore';
import {mountPlayerBoxscore} from './features/players/player-boxscore-runtime';
import {createScoutingProjectionStore,mountScoutingProjectionStore} from './features/scouting/state/scouting-projections';
import {installAnalysisQueryBridge,mountAnalysisQueryPerformance} from './features/analytics/analysis-query-runtime';
import {installAnalysisNormalizeBridge} from './features/analytics/analysis-normalize-runtime';
import {installAnalysisOperationsBridge} from './features/analytics/analysis-operations-runtime';
import {installAnalysisExportBridge} from './features/analytics/analysis-export-runtime';
import {installRenderMetricsBridge} from './diagnostics/render-performance';
import {installAnalysisViewBridge} from './features/analytics/analysis-view-runtime';
import {installRallySearchViewBridge} from './features/analytics/rally-search-view-runtime';
import {installRallySearchControls} from './features/analytics/rally-search-controls';
import {installScoutingDraftBridge} from './features/scouting/state/scouting-speed-draft-runtime';
import {installScoutingPreflightBridge} from './features/scouting/state/scouting-preflight-runtime';
import {installRegistrationGuardBridge} from './features/scouting/engine/scout-registration-guard-runtime';
import {installScoutingPreparationBridge} from './features/scouting/engine/scout-action-preparation-runtime';
import {installScoutingLexerBridge} from './features/scouting/engine/scout-code-lexer-runtime';
import {installScoutingExtensionsBridge} from './features/scouting/engine/scout-grammar-extensions-runtime';
import {installScoutPlayerResolverBridge} from './features/scouting/engine/scout-player-resolution-runtime';
import {installScoutActionBuilderBridge} from './features/scouting/engine/scout-action-builder-runtime';
import {installScoutCodeFormatBridge} from './features/scouting/engine/scout-code-format-runtime';
import {installScoutCodeBuilderBridge} from './features/scouting/engine/scout-code-builder-runtime';
import {installScoutRegistrationBridge} from './features/scouting/engine/scout-action-registration-runtime';
import {installRallyEditorLane} from './features/match/rally-editor-lane-runtime';
import {installHistoricalRestoreLane} from './infrastructure/recovery/scout-historical-restore-runtime';
export {buildScoutPlayerStats,scoutPlayerSkillMetric} from './features/analytics/scout-player-statistics';
export {scoutTacticalSequenceRows,summarizeTacticalSequences,filterTacticalDistribution,scoutRotationProfiles} from './features/tactical/scout-tactical-sequences';
export {summarizeScoutMatch} from './features/analytics/scout-match-summary';
import {installNativeRallyPlan} from './features/match/scout-native-rally-plan-runtime';
import {installSharedMatchContext} from './state/shared-match-context-runtime';
import {installSharedRallyTimeline} from './state/shared-rally-timeline-runtime';
import {installBootstrapCoordinator} from './app/bootstrap-coordinator';
import {installRuntimeHealthBridge,mountRuntimeHealthPanel} from './diagnostics/runtime-health-runtime';
import {installScoutActionMetadataBridge} from './features/scouting/engine/scout-action-metadata-runtime';
import {installScoutActionNormalizerBridge} from './features/scouting/engine/scout-action-normalizer-runtime';
import {installScoutTacticalFieldsBridge} from './features/scouting/engine/scout-action-tactical-fields-runtime';
import {installScoutAdvancedFieldsBridge} from './features/scouting/engine/scout-action-advanced-fields-runtime';
import {installScoutIdentityFieldsBridge} from './features/scouting/engine/scout-action-identity-fields-runtime';
import {installScoutMatchVideoContainerBridge} from './features/video/scout-match-video-container-runtime';
import {installMatchVideoOverlayBridge} from './features/video/scout-match-video-overlay-runtime';
import {installMatchManualResultBridge} from './features/match/scout-match-manual-result-runtime';
import {installRallyVideoBoundsBridge} from './features/video/scout-rally-video-bounds-runtime';
import {installMatchFinalizationBridge} from './features/match/scout-match-finalization-runtime';
import {installLiveRallyWriterBridge} from './features/match/rally-writer-runtime';
import {installRallyRecordBridge} from './features/match/rally-record-runtime';
import {installLocalSaveReceiptBridge} from './infrastructure/storage/scout-local-save-receipt-runtime';
import {installLocalReadbackBridge} from './infrastructure/storage/scout-local-readback-runtime';
import {installScoutIndexedJournalBridge} from './infrastructure/storage/scout-indexed-journal-runtime';
import {installClubLocalStoreBridge} from './infrastructure/storage/club-local-store-runtime';
import {installClubSnapshotBridge} from './infrastructure/storage/club-snapshot-runtime';
import {mountClubPilotPanel} from './infrastructure/storage/club-repository-runtime';
import {mountClubEntityPanel} from './infrastructure/storage/club-entity-runtime';
import {mountClubRecoveryPanel} from './infrastructure/recovery/club-recovery-runtime';
import {mountClubRehydrationPanel} from './infrastructure/recovery/club-entity-rehydration-runtime';
import {mountPlayerShadowPanel} from './infrastructure/storage/player-shadow-runtime';
import {mountTrainingShadowPanel} from './infrastructure/storage/training-shadow-runtime';
import {installStabilityDiagnostics} from './diagnostics/stability-runtime';
import {installTrainingPlanningBridge} from './features/training/planning-runtime';
import {installTrainingCatalogBridge} from './features/training/catalog-runtime';
import {installTrainingFilterBridge} from './features/training/library-filter-runtime';
import {readCanonicalMatch,readCanonicalLiveActions,canonicalReaders} from './state/match-state-contract';
import {mountRallyShadowPanel} from './diagnostics/domain-rally-shadow-runtime';
import {installMultiDeviceAPI,mountMultiDevicePanel} from './infrastructure/sync/multi-device-runtime';
import {installCloudChanges} from './infrastructure/sync/cloud-changes.mjs';
import {mountVideoLibraryHealth} from './features/video/library-health';
import {installMatchReportLoader} from './features/reports/report-runtime';
export {installMatchReportLoader} from './features/reports/report-runtime';
import {mountConfirmedStoragePanel} from './infrastructure/storage/confirmed-storage-check-runtime';
export {CONFIRMED_CLUB_STORAGE_KEY,CONFIRMED_CLUB_PACKED_PREFIX,
 readConfirmedClubState} from './infrastructure/storage/confirmed-club-state';
export {inspectConfirmedStorage,mountConfirmedStoragePanel}
 from './infrastructure/storage/confirmed-storage-check-runtime';
export {LIBRARY_HEALTH_VERSION,formatLibraryBytes,recordingKind,recordingLabel,
 inspectLibraryQuota,auditLibraryIndices,classifyLibraryRecording,inspectLibraryChunks,
 mountVideoLibraryHealth} from './features/video/library-health';
export {inspectCodeShape,compareNativeCode} from './domain/code-grammar';
export {verifyRallyScore,auditMatchScores} from './domain/scoring';
export {nextRotation,projectPoint} from './domain/rotation';
export {planAwardPoint,planUndoLastRally,inspectClosedRally} from './domain/rally-transition';
export {projectSetBoundary,inspectRallyRestoration} from './domain/rally-boundaries';
export {compareConfirmedPoint,createRallyShadowSession} from './domain/rally-shadow';
export {createRallyTransactionPilot} from './features/match/rally-transaction-pilot';
export {installLiveRallyWriterBridge,RALLY_WRITER_VERSION} from './features/match/rally-writer-runtime';
export {assembleClosedRally,assembleRestoredLiveRally,sameRallyRecord} from './features/match/rally-record';
export {installRallyRecordBridge} from './features/match/rally-record-runtime';
export {classifyLocalSaveReceipt} from './infrastructure/storage/scout-local-save-receipt';
export {installLocalSaveReceiptBridge} from './infrastructure/storage/scout-local-save-receipt-runtime';
export {captureLocalMatchSnapshot,verifyStoredLocalMatch,
 MAX_STORED_STATE_CHARS,MAX_LOCAL_MATCH_CHARS,MAX_PACKED_STATE_CHARS}
 from './infrastructure/storage/scout-local-readback';
export {installLocalReadbackBridge} from './infrastructure/storage/scout-local-readback-runtime';
export {writeScoutJournalTransaction} from './infrastructure/storage/scout-indexed-journal';
export {installScoutIndexedJournalBridge} from './infrastructure/storage/scout-indexed-journal-runtime';
export {writeClubLocalState} from './infrastructure/storage/club-local-store';
export {installClubLocalStoreBridge} from './infrastructure/storage/club-local-store-runtime';
export {serializeClubSnapshot,serializeClubIndependentLibrary} from './infrastructure/storage/club-snapshot';
export {installClubSnapshotBridge} from './infrastructure/storage/club-snapshot-runtime';
export {planClubPartitions,sameClubPartitionPlan,MAX_CLUB_PARTITION_CHARS} from './infrastructure/storage/club-partitions';
export {pilotClubPartitions,removeClubPilot,CLUB_PILOT_DB} from './infrastructure/storage/club-repository';
export {mountClubPilotPanel} from './infrastructure/storage/club-repository-runtime';
export {planClubEntities,sameClubEntityData,MAX_ENTITY_ROWS} from './infrastructure/storage/club-entity-plan';
export {pilotClubEntityDelta} from './infrastructure/storage/club-entity-repository';
export {mountClubEntityPanel} from './infrastructure/storage/club-entity-runtime';
export {inspectClubEntityRecovery} from './infrastructure/recovery/club-recovery';
export {previewHistoricIds,rehearseHistoricIds} from './infrastructure/recovery/club-id-migration';
export {mountClubRecoveryPanel} from './infrastructure/recovery/club-recovery-runtime';
export {reconstructClubEntityFields,rehearseClubEntityRecovery} from './infrastructure/recovery/club-entity-rehydration';
export {mountClubRehydrationPanel} from './infrastructure/recovery/club-entity-rehydration-runtime';
export {planPlayerShadow,writePlayerShadow,inspectPlayerShadow,deletePlayerShadow,
 PLAYER_SHADOW_DB} from './infrastructure/storage/player-shadow';
export {mountPlayerShadowPanel} from './infrastructure/storage/player-shadow-runtime';
export {tryAcquirePlayerShadowLock,PLAYER_SHADOW_LOCK} from './infrastructure/storage/player-shadow-lock';
export {preparePlayerShadowBackup,reconstructPlayersForBackup} from './infrastructure/storage/player-shadow-backup';
export {PLAYER_REOPEN_TICKET_KEY,parsePlayerReopenTicket,digestOriginalClub,
 preparePlayerReopenTicket,verifyPlayerReopenTicket} from './infrastructure/storage/player-shadow-reopen';
export {PLAYER_COLD_REOPEN_KEY,preparePlayerColdReopen,
 verifyPlayerColdReopen} from './infrastructure/storage/player-shadow-cold-recovery';
export {TRAINING_SHADOW_DB,TRAINING_FIELDS,planTrainingShadow,writeTrainingShadow,
 inspectTrainingShadow,deleteTrainingShadow} from './infrastructure/storage/training-shadow';
export {TRAINING_SHADOW_LOCK,mountTrainingShadowPanel} from './infrastructure/storage/training-shadow-runtime';
export {reconstructTrainingsForBackup,prepareTrainingShadowBackup}
 from './infrastructure/storage/training-shadow-backup';
export {TRAINING_COLD_REOPEN_KEY,parseTrainingColdTicket,
 prepareTrainingColdReopen,verifyTrainingColdReopen}
 from './infrastructure/storage/training-shadow-cold-recovery';
export {classifyTrainingPlan,formatTrainingLocalDate,startOfTrainingWeek,totalTrainingMinutes}
 from './features/training/planning-core';
export {TRAINING_CATALOG_SCHEMA,TRAINING_GROUP_COUNTS,loadTrainingCatalog,loadTrainingGroup}
 from './features/training/catalog-loader';
export {installTrainingPlanningBridge} from './features/training/planning-runtime';
export {installTrainingCatalogBridge} from './features/training/catalog-runtime';
export {filterTrainingLibrary} from './features/training/library-filter';
export {findSimilarExercises,auditSimilarExercises} from './features/training/library-similarity';
export {installTrainingFilterBridge} from './features/training/library-filter-runtime';
export {summarizeStability} from './diagnostics/stability-core';
export {inspectStability,mountStability,installStabilityDiagnostics} from './diagnostics/stability-runtime';
export {captureRecoveryFrame,changedRecoveryAreas,equalRecoveryFrames,classifyRecoveryEvidence}
 from './infrastructure/recovery/rally-recovery-evidence';
export {inspectJournalRecovery} from './infrastructure/recovery/journal-recovery-inspector';
export {reportDeviceValidation,parseDeviceValidation,compareDeviceValidation}
 from './infrastructure/sync/multi-device-validation';
export {installMultiDeviceAPI,mountMultiDevicePanel};
export {mountRallyShadowPanel};
export {attackEfficiency,sideOutBreakPoint} from './domain/statistics';
export {CONTACT_GRADES,emptyContactTally,recordContactGrade,tallySkillContacts,mergeContactTallies,attackCounts,receptionCounts} from './domain/contact-statistics';
export {wholePercent,tenthPercent,attackRate} from './domain/statistical-rates';
export {summarizeDVReference,validDVRule,DV_REFERENCE_PROFILE,DV_GRADES} from './domain/dv-reference-statistics';
export {inspectSubstitution} from './domain/substitutions';
export {inspectMatchDomain,mountDomainDiagnostic};
export {classifyPreflight,createShadowSession} from './domain/shadow-validation';
export {mountShadowPanel};
export {classifyStoredAction,auditCommittedMatch} from './domain/committed-audit';
export {mountCommittedPanel};
export {mountGrammarPanel};
export {mountObservablePanel,createObservableMatchStore,projectObservableMatch};
export {inspectLiveSetStatistics,mountLiveStatisticsPanel};
export {inspectPlayerBoxscore,mountPlayerBoxscore};
export {createScoutingProjectionStore,mountScoutingProjectionStore};
export {queryRallies,normalizeRallySearchFilters,SEARCH_FILTERS} from './features/analytics/analysis-query';
export {installAnalysisQueryBridge,mountAnalysisQueryPerformance};
export {normalizeAnalysisMatch,normalizeAnalysisZone} from './features/analytics/analysis-normalizer';
export {installAnalysisNormalizeBridge};
export {filterAnalysis,evaluateAnalysisContacts,calculateAnalysisPoints,
 inspectAnalysisCoverage,reconcileAnalysisPoints} from './features/analytics/analysis-operations';
export {installAnalysisOperationsBridge};
export {exportAnalysisCSV,escapeAnalysisCSVCell} from './features/analytics/analysis-export';
export {invalidateAnalysisIndex,inspectAnalysisIndexDiagnostics,MAX_INDEXED_CONTACTS}
 from './features/analytics/analysis-index';
export {installAnalysisExportBridge};
export {createReadOnlyRenderGate,installRenderMetricsBridge} from './diagnostics/render-performance';
export {renderDataEngineView} from './features/analytics/analysis-view';
export {installAnalysisViewBridge};
export {renderRallySearchView,catalogRallySearch} from './features/analytics/rally-search-view';
export {installRallySearchViewBridge};
export {installRallySearchControls,readRallySearchPresets,RALLY_SEARCH_PRESETS_KEY}
 from './features/analytics/rally-search-controls';
export {parseScoutingDraftHead,applyScoutingDraftSkill,applyScoutingDraftRating,
 cycleScoutingDraftRating,recentScoutingDraftCodes} from './features/scouting/state/scouting-speed-draft';
export {inspectScoutingSequence,MAX_SEQUENCE_CHARACTERS,MAX_SEQUENCE_CONTACTS}
 from './features/scouting/state/scouting-sequence-check';
export {installScoutingDraftBridge};
export {classifyScoutingPreflight} from './features/scouting/state/scouting-preflight';
export {installScoutingPreflightBridge};
export {inspectRegistrationConditions} from './features/scouting/engine/scout-registration-guard';
export {installRegistrationGuardBridge};
export {prepareNativeScoutingAction,inspectNativePreparation} from './features/scouting/engine/scout-action-preparation';
export {installScoutingPreparationBridge};
export {lexScoutingCode} from './features/scouting/engine/scout-code-lexer';
export {installScoutingLexerBridge};
export {scanSubzoneExtension,scanConeExtension,scanAdvancedExtension}
 from './features/scouting/engine/scout-grammar-extensions';
export {installScoutingExtensionsBridge};
export {resolveOwnScoutingPlayer} from './features/scouting/engine/scout-player-resolution';
export {installScoutPlayerResolverBridge};
export {buildScoutingActionBase,ownScoutingPlayerFields,opponentScoutingPlayerFields}
 from './features/scouting/engine/scout-action-builder';
export {installScoutActionBuilderBridge};
export {normalizeContactMetadata,buildScoutCodeV830} from './features/scouting/engine/scout-code-format';
export {installScoutCodeFormatBridge};
export {prepareScoutingCodeInput,finishScoutingCode} from './features/scouting/engine/scout-code-builder';
export {installScoutCodeBuilderBridge};
export {prepareContactRegistration} from './features/scouting/engine/scout-action-registration';
export {installScoutRegistrationBridge};
export {registerNativeScoutingAction} from './features/scouting/engine/scout-registration-lane';
export {installScoutRegistrationLane} from './features/scouting/engine/scout-registration-lane-runtime';
export {dispatchNativeDirectAction} from './features/scouting/engine/scout-direct-action-lane';
export {installScoutDirectActionLane} from './features/scouting/engine/scout-direct-action-runtime';
export {captureRallyEditorScope,isRallyEditorScopeCurrent,syncRallyEditorDraftCodes,
 changeRallyEditorDraft,prepareRallyCorrection} from './features/match/rally-editor-lane';
export {installRallyEditorLane} from './features/match/rally-editor-lane-runtime';
export {captureHistoricalRestoreTicket,isHistoricalRestoreTicketCurrent}
 from './infrastructure/recovery/scout-historical-restore-gate';
export {installHistoricalRestoreLane} from './infrastructure/recovery/scout-historical-restore-runtime';
export {executeNativeRallyCommand} from './features/match/scout-rally-command-lane';
export {installRallyCommandLane} from './features/match/scout-rally-command-runtime';
export {createLiveRallyController} from './features/match/scout-rally-controller';
export {installLiveRallyController} from './features/match/scout-rally-controller-runtime';
export {nativeSetTarget,nativeSetHasWinner,nativeCountWonSets,nativeRotateValues}
 from './features/match/scout-native-score-rules';
export {installNativeScoreRules} from './features/match/scout-native-score-rules-runtime';
export {nativeNextRotationNo,planNativePoint,planNativeUndo}
 from './features/match/scout-native-rally-plan';
export {installNativeRallyPlan} from './features/match/scout-native-rally-plan-runtime';
export {captureSharedMatchFrame,isSharedMatchFrameCurrent,selectSharedAnalysisMatch}
 from './state/shared-match-context';
export {installSharedMatchContext,readSharedMatch} from './state/shared-match-context-runtime';
export {listClosedRallyRefs,lastClosedRallyRef,listClosedRallies,
 projectRallyReviewRows,projectRecentRallies} from './state/shared-rally-timeline';
export {installSharedRallyTimeline} from './state/shared-rally-timeline-runtime';
export {installBootstrapCoordinator} from './app/bootstrap-coordinator';
export {inspectRuntimeHealth} from './diagnostics/runtime-health';
export {installRuntimeHealthBridge,mountRuntimeHealthPanel} from './diagnostics/runtime-health-runtime';
export {projectDataVolleyFields,readActionVideoTime,normalizeActionVideoTimestamp}
 from './features/scouting/engine/scout-action-metadata';
export {installScoutActionMetadataBridge};
export {normalizeScoutingActionBase} from './features/scouting/engine/scout-action-normalizer';
export {installScoutActionNormalizerBridge};
export {normalizeTacticalActionFields} from './features/scouting/engine/scout-action-tactical-fields';
export {installScoutTacticalFieldsBridge};
export {normalizeAdvancedScoutingFields} from './features/scouting/engine/scout-action-advanced-fields';
export {installScoutAdvancedFieldsBridge};
export {normalizeScoutingIdentityFields} from './features/scouting/engine/scout-action-identity-fields';
export {installScoutIdentityFieldsBridge};
export {normalizeScoutingMatchVideoContainer} from './features/video/scout-match-video-container';
export {installScoutMatchVideoContainerBridge};
export {normalizeMatchVideoOverlay} from './features/video/scout-match-video-overlay';
export {installMatchVideoOverlayBridge};
export {normalizeMatchManualResult} from './features/match/scout-match-manual-result';
export {installMatchManualResultBridge};
export {normalizeRallyVideoBounds} from './features/video/scout-rally-video-bounds';
export {installRallyVideoBoundsBridge};
export {normalizeMatchFinalizationFields} from './features/match/scout-match-finalization-fields';
export {installMatchFinalizationBridge};
export {readCanonicalMatch,readCanonicalLiveActions,canonicalReaders};
export {findCanonicalMatchSource,readCanonicalSet} from './state/match-state-contract';

if(typeof window!=='undefined'&&window.document){
 const bootstrap=installBootstrapCoordinator(window,{
 installBridges:()=>{
 runStartupGroup(window,'early',[
  ['installStabilityDiagnostics',()=>{ return installStabilityDiagnostics(window);}],
  ['installMatchReportLoader',()=>{ return installMatchReportLoader(window);}],
 ]);
 runStartupGroup(window,'training-video',[
  ['installTrainingPlanningBridge',()=>{ return installTrainingPlanningBridge(window);}],
  ['installTrainingCatalogBridge',()=>{ return installTrainingCatalogBridge(window);}],
  ['installTrainingFilterBridge',()=>{ return installTrainingFilterBridge(window);}],
 ]);
 runStartupGroup(window,'scouting-commands',[
  ['installScoutingDraftBridge',()=>{ return installScoutingDraftBridge(window);}],
  ['installScoutingPreflightBridge',()=>{ return installScoutingPreflightBridge(window);}],
  ['installRegistrationGuardBridge',()=>{ return installRegistrationGuardBridge(window);}],
  ['installScoutingPreparationBridge',()=>{ return installScoutingPreparationBridge(window);}],
  ['installScoutingLexerBridge',()=>{ return installScoutingLexerBridge(window);}],
  ['installScoutingExtensionsBridge',()=>{ return installScoutingExtensionsBridge(window);}],
  ['installScoutPlayerResolverBridge',()=>{ return installScoutPlayerResolverBridge(window);}],
  ['installScoutActionBuilderBridge',()=>{ return installScoutActionBuilderBridge(window);}],
  ['installScoutCodeFormatBridge',()=>{ return installScoutCodeFormatBridge(window);}],
  ['installScoutCodeBuilderBridge',()=>{ return installScoutCodeBuilderBridge(window);}],
  ['installScoutRegistrationBridge',()=>{ return installScoutRegistrationBridge(window);}],
  ['installRallyEditorLane',()=>{ return installRallyEditorLane(window);}],
  ['installHistoricalRestoreLane',()=>{ return installHistoricalRestoreLane(window);}],
 ]);
 runStartupGroup(window,'match-context',[
  ['installNativeRallyPlan',()=>{ return installNativeRallyPlan(window);}],
  ['installSharedMatchContext',()=>{ return installSharedMatchContext(window);}],
  ['installSharedRallyTimeline',()=>{ return installSharedRallyTimeline(window);}],
  ['installRuntimeHealthBridge',()=>{ return installRuntimeHealthBridge(window);}],
 ]);
 runStartupGroup(window,'scouting-fields',[
  ['installScoutActionMetadataBridge',()=>{ return installScoutActionMetadataBridge(window);}],
  ['installScoutActionNormalizerBridge',()=>{ return installScoutActionNormalizerBridge(window);}],
  ['installScoutTacticalFieldsBridge',()=>{ return installScoutTacticalFieldsBridge(window);}],
  ['installScoutAdvancedFieldsBridge',()=>{ return installScoutAdvancedFieldsBridge(window);}],
  ['installScoutIdentityFieldsBridge',()=>{ return installScoutIdentityFieldsBridge(window);}],
  ['installScoutMatchVideoContainerBridge',()=>{ return installScoutMatchVideoContainerBridge(window);}],
  ['installMatchVideoOverlayBridge',()=>{ return installMatchVideoOverlayBridge(window);}],
  ['installMatchManualResultBridge',()=>{ return installMatchManualResultBridge(window);}],
  ['installRallyVideoBoundsBridge',()=>{ return installRallyVideoBoundsBridge(window);}],
  ['installMatchFinalizationBridge',()=>{ return installMatchFinalizationBridge(window);}],
 ]);
 runStartupGroup(window,'persistence-sync',[
  ['installLiveRallyWriterBridge',()=>{ return installLiveRallyWriterBridge(window);}],
  ['installRallyRecordBridge',()=>{ return installRallyRecordBridge(window);}],
  ['installLocalSaveReceiptBridge',()=>{ return installLocalSaveReceiptBridge(window);}],
  ['installLocalReadbackBridge',()=>{ return installLocalReadbackBridge(window);}],
  ['installScoutIndexedJournalBridge',()=>{ return installScoutIndexedJournalBridge(window);}],
  ['installClubLocalStoreBridge',()=>{ return installClubLocalStoreBridge(window);}],
  ['installClubSnapshotBridge',()=>{ return installClubSnapshotBridge(window);}],
  ['installMultiDeviceAPI',()=>{ return installMultiDeviceAPI(window);}],
  ['installCloudChanges',()=>{ return installCloudChanges(window);}],
 ]);
 runStartupGroup(window,'analysis-video',[
  ['installRenderMetricsBridge',()=>{ return installRenderMetricsBridge(window);}],
  ['installAnalysisViewBridge',()=>{ return installAnalysisViewBridge(window);}],
  ['installRallySearchViewBridge',()=>{ return installRallySearchViewBridge(window);}],
  ['installRallySearchControls',()=>{ return installRallySearchControls(window);}],
  ['installAnalysisQueryBridge',()=>{ return installAnalysisQueryBridge(window);}],
  ['installAnalysisNormalizeBridge',()=>{ return installAnalysisNormalizeBridge(window);}],
  ['installAnalysisOperationsBridge',()=>{ return installAnalysisOperationsBridge(window);}],
  ['installAnalysisExportBridge',()=>{ return installAnalysisExportBridge(window);}],
  ['mountVideoLibraryHealth',()=>{ return mountVideoLibraryHealth(window);}],
 ]);
 },
 mountUi:()=>{
 runStartupGroup(window,'ui-scouting',[
  ['mountObservablePanel',()=>{ return mountObservablePanel(window);}],
  ['mountScoutingProjectionStore',()=>{ return mountScoutingProjectionStore(window);}],
  ['mountAnalysisQueryPerformance',()=>{ return mountAnalysisQueryPerformance(window);}],
  ['mountDomainDiagnostic',()=>{ return mountDomainDiagnostic(window);}],
  ['mountShadowPanel',()=>{ return mountShadowPanel(window);}],
  ['mountCommittedPanel',()=>{ return mountCommittedPanel(window);}],
  ['mountGrammarPanel',()=>{ return mountGrammarPanel(window);}],
  ['mountLiveStatisticsPanel',()=>{ return mountLiveStatisticsPanel(window);}],
  ['mountPlayerBoxscore',()=>{ return mountPlayerBoxscore(window);}],
  ['mountRallyShadowPanel',()=>{ return mountRallyShadowPanel(window);}],
 ]);
 runStartupGroup(window,'ui-club',[
  ['mountMultiDevicePanel',()=>{ return mountMultiDevicePanel(window);}],
  ['mountClubPilotPanel',()=>{ return mountClubPilotPanel(window);}],
  ['mountClubEntityPanel',()=>{ return mountClubEntityPanel(window);}],
  ['mountClubRecoveryPanel',()=>{ return mountClubRecoveryPanel(window);}],
  ['mountClubRehydrationPanel',()=>{ return mountClubRehydrationPanel(window);}],
  ['mountPlayerShadowPanel',()=>{ return mountPlayerShadowPanel(window);}],
  ['mountTrainingShadowPanel',()=>{ return mountTrainingShadowPanel(window);}],
 ]);
 runStartupGroup(window,'ui-health',[
  ['mountConfirmedStoragePanel',()=>{ return mountConfirmedStoragePanel(window);}],
  ['mountRuntimeHealthPanel',()=>{ return mountRuntimeHealthPanel(window);}],
 ]);
 }});
 bootstrap.start();
}
