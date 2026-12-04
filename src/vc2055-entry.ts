import {runStartupGroup} from './app/startup-plan';
/* V20.5.5 · typed volleyball-domain library, with a read-only live consumer. */
import {mountDomainDiagnostic,inspectMatchDomain} from './domain/runtime';
import {mountShadowPanel} from './domain/shadow-runtime';
import {mountCommittedPanel} from './domain/committed-runtime';
import {mountGrammarPanel} from './domain/grammar-runtime';
import {mountObservablePanel} from './state/runtime';
import {createObservableMatchStore,projectObservableMatch} from './state/match-observable';
import {inspectLiveSetStatistics} from './state/live-statistics';
import {mountLiveStatisticsPanel} from './state/live-statistics-runtime';
import {inspectPlayerBoxscore} from './state/player-boxscore';
import {mountPlayerBoxscore} from './state/player-boxscore-runtime';
import {createScoutingProjectionStore,mountScoutingProjectionStore} from './state/scouting-projections';
import {installAnalysisQueryBridge,mountAnalysisQueryPerformance} from './state/analysis-query-runtime';
import {installAnalysisNormalizeBridge} from './state/analysis-normalize-runtime';
import {installAnalysisOperationsBridge} from './state/analysis-operations-runtime';
import {installAnalysisExportBridge} from './state/analysis-export-runtime';
import {installRenderMetricsBridge} from './state/render-performance';
import {installAnalysisViewBridge} from './state/analysis-view-runtime';
import {installRallySearchViewBridge} from './state/rally-search-view-runtime';
import {installRallySearchControls} from './state/rally-search-controls';
import {installScoutingDraftBridge} from './state/scouting-speed-draft-runtime';
import {installScoutingPreflightBridge} from './state/scouting-preflight-runtime';
import {installRegistrationGuardBridge} from './domain/scout-registration-guard-runtime';
import {installScoutingPreparationBridge} from './domain/scout-action-preparation-runtime';
import {installScoutingLexerBridge} from './domain/scout-code-lexer-runtime';
import {installScoutingExtensionsBridge} from './domain/scout-grammar-extensions-runtime';
import {installScoutPlayerResolverBridge} from './domain/scout-player-resolution-runtime';
import {installScoutActionBuilderBridge} from './domain/scout-action-builder-runtime';
import {installScoutCodeFormatBridge} from './domain/scout-code-format-runtime';
import {installScoutCodeBuilderBridge} from './domain/scout-code-builder-runtime';
import {installScoutRegistrationBridge} from './domain/scout-action-registration-runtime';
import {installScoutRegistrationLane} from './domain/scout-registration-lane-runtime';
import {installScoutDirectActionLane} from './domain/scout-direct-action-runtime';
import {installRallyEditorLane} from './domain/rally-editor-lane-runtime';
import {installHistoricalRestoreLane} from './domain/scout-historical-restore-runtime';
import {installRallyCommandLane} from './domain/scout-rally-command-runtime';
import {installLiveRallyController} from './domain/scout-rally-controller-runtime';
import {installNativeScoreRules} from './domain/scout-native-score-rules-runtime';
import {installScoutMatchSummary} from './domain/scout-match-summary-runtime';
import {installScoutRecordNormalization} from './domain/scout-record-normalization-runtime';
import {installScoutMatchState} from './domain/scout-match-state-runtime';
import {installScoutAnalytics} from './domain/scout-analytics-runtime';
import {installScoutTacticalQueries} from './domain/scout-tactical-query-runtime';
export {installScoutAnalytics} from './domain/scout-analytics-runtime';
export {buildScoutPlayerStats,scoutPlayerSkillMetric} from './domain/scout-player-statistics';
export {scoutTacticalSequenceRows,summarizeTacticalSequences,filterTacticalDistribution,scoutRotationProfiles} from './domain/scout-tactical-sequences';
export {summarizeScoutMatch} from './domain/scout-match-summary';
export {installScoutMatchSummary} from './domain/scout-match-summary-runtime';
import {installNativeRallyPlan} from './domain/scout-native-rally-plan-runtime';
import {installSharedMatchContext} from './state/shared-match-context-runtime';
import {installSharedRallyTimeline} from './state/shared-rally-timeline-runtime';
import {installBootstrapCoordinator} from './state/bootstrap-coordinator';
import {installRuntimeHealthBridge,mountRuntimeHealthPanel} from './state/runtime-health-runtime';
import {installScoutActionMetadataBridge} from './domain/scout-action-metadata-runtime';
import {installScoutActionNormalizerBridge} from './domain/scout-action-normalizer-runtime';
import {installScoutTacticalFieldsBridge} from './domain/scout-action-tactical-fields-runtime';
import {installScoutAdvancedFieldsBridge} from './domain/scout-action-advanced-fields-runtime';
import {installScoutIdentityFieldsBridge} from './domain/scout-action-identity-fields-runtime';
import {installScoutMatchVideoContainerBridge} from './domain/scout-match-video-container-runtime';
import {installMatchVideoOverlayBridge} from './domain/scout-match-video-overlay-runtime';
import {installMatchManualResultBridge} from './domain/scout-match-manual-result-runtime';
import {installRallyVideoBoundsBridge} from './domain/scout-rally-video-bounds-runtime';
import {installMatchFinalizationBridge} from './domain/scout-match-finalization-runtime';
import {installLiveRallyWriterBridge} from './domain/rally-writer-runtime';
import {installRallyRecordBridge} from './domain/rally-record-runtime';
import {installLocalSaveReceiptBridge} from './domain/scout-local-save-receipt-runtime';
import {installLocalReadbackBridge} from './domain/scout-local-readback-runtime';
import {installScoutIndexedJournalBridge} from './domain/scout-indexed-journal-runtime';
import {installClubLocalStoreBridge} from './domain/club-local-store-runtime';
import {installClubSnapshotBridge} from './domain/club-snapshot-runtime';
import {mountClubPilotPanel} from './state/club-repository-runtime';
import {mountClubEntityPanel} from './state/club-entity-runtime';
import {mountClubRecoveryPanel} from './state/club-recovery-runtime';
import {mountClubRehydrationPanel} from './state/club-entity-rehydration-runtime';
import {mountPlayerShadowPanel} from './state/player-shadow-runtime';
import {mountTrainingShadowPanel} from './state/training-shadow-runtime';
import {installStabilityDiagnostics} from './diagnostics/stability-runtime';
import {installTrainingSessionBridge} from './training/session-runtime';
import {installClipReadBridge} from './video/clip-read-runtime';
import {installTrainingPlanningBridge} from './training/planning-runtime';
import {installTrainingCatalogBridge} from './training/catalog-runtime';
import {installTrainingFilterBridge} from './training/library-filter-runtime';
import {readCanonicalMatch,readCanonicalLiveActions,canonicalReaders} from './state/match-state-contract';
import {mountRallyShadowPanel} from './domain/rally-shadow-runtime';
import {installMultiDeviceAPI,mountMultiDevicePanel} from './domain/multi-device-runtime';
import {mountVideoLibraryHealth} from './video/library-health';
import {installMatchReportLoader} from './reports/report-runtime';
export {installMatchReportLoader} from './reports/report-runtime';
import {mountConfirmedStoragePanel} from './state/confirmed-storage-check-runtime';
export {CONFIRMED_CLUB_STORAGE_KEY,CONFIRMED_CLUB_PACKED_PREFIX,
 readConfirmedClubState} from './state/confirmed-club-state';
export {inspectConfirmedStorage,mountConfirmedStoragePanel}
 from './state/confirmed-storage-check-runtime';
export {LIBRARY_HEALTH_VERSION,formatLibraryBytes,recordingKind,recordingLabel,
 inspectLibraryQuota,auditLibraryIndices,classifyLibraryRecording,inspectLibraryChunks,
 mountVideoLibraryHealth} from './video/library-health';
export {inspectCodeShape,compareNativeCode} from './domain/code-grammar';
export {verifyRallyScore,auditMatchScores} from './domain/scoring';
export {nextRotation,projectPoint} from './domain/rotation';
export {planAwardPoint,planUndoLastRally,inspectClosedRally} from './domain/rally-transition';
export {projectSetBoundary,inspectRallyRestoration} from './domain/rally-boundaries';
export {compareConfirmedPoint,createRallyShadowSession} from './domain/rally-shadow';
export {createRallyTransactionPilot} from './domain/rally-transaction-pilot';
export {installLiveRallyWriterBridge,RALLY_WRITER_VERSION} from './domain/rally-writer-runtime';
export {assembleClosedRally,assembleRestoredLiveRally,sameRallyRecord} from './domain/rally-record';
export {installRallyRecordBridge} from './domain/rally-record-runtime';
export {classifyLocalSaveReceipt} from './domain/scout-local-save-receipt';
export {installLocalSaveReceiptBridge} from './domain/scout-local-save-receipt-runtime';
export {captureLocalMatchSnapshot,verifyStoredLocalMatch,
 MAX_STORED_STATE_CHARS,MAX_LOCAL_MATCH_CHARS,MAX_PACKED_STATE_CHARS}
 from './domain/scout-local-readback';
export {installLocalReadbackBridge} from './domain/scout-local-readback-runtime';
export {writeScoutJournalTransaction} from './domain/scout-indexed-journal';
export {installScoutIndexedJournalBridge} from './domain/scout-indexed-journal-runtime';
export {writeClubLocalState} from './domain/club-local-store';
export {installClubLocalStoreBridge} from './domain/club-local-store-runtime';
export {serializeClubSnapshot,serializeClubIndependentLibrary} from './domain/club-snapshot';
export {installClubSnapshotBridge} from './domain/club-snapshot-runtime';
export {planClubPartitions,sameClubPartitionPlan,MAX_CLUB_PARTITION_CHARS} from './state/club-partitions';
export {pilotClubPartitions,removeClubPilot,CLUB_PILOT_DB} from './state/club-repository';
export {mountClubPilotPanel} from './state/club-repository-runtime';
export {planClubEntities,sameClubEntityData,MAX_ENTITY_ROWS} from './state/club-entity-plan';
export {pilotClubEntityDelta} from './state/club-entity-repository';
export {mountClubEntityPanel} from './state/club-entity-runtime';
export {inspectClubEntityRecovery} from './state/club-recovery';
export {previewHistoricIds,rehearseHistoricIds} from './state/club-id-migration';
export {mountClubRecoveryPanel} from './state/club-recovery-runtime';
export {reconstructClubEntityFields,rehearseClubEntityRecovery} from './state/club-entity-rehydration';
export {mountClubRehydrationPanel} from './state/club-entity-rehydration-runtime';
export {planPlayerShadow,writePlayerShadow,inspectPlayerShadow,deletePlayerShadow,
 PLAYER_SHADOW_DB} from './state/player-shadow';
export {mountPlayerShadowPanel} from './state/player-shadow-runtime';
export {tryAcquirePlayerShadowLock,PLAYER_SHADOW_LOCK} from './state/player-shadow-lock';
export {preparePlayerShadowBackup,reconstructPlayersForBackup} from './state/player-shadow-backup';
export {PLAYER_REOPEN_TICKET_KEY,parsePlayerReopenTicket,digestOriginalClub,
 preparePlayerReopenTicket,verifyPlayerReopenTicket} from './state/player-shadow-reopen';
export {PLAYER_COLD_REOPEN_KEY,preparePlayerColdReopen,
 verifyPlayerColdReopen} from './state/player-shadow-cold-recovery';
export {TRAINING_SHADOW_DB,TRAINING_FIELDS,planTrainingShadow,writeTrainingShadow,
 inspectTrainingShadow,deleteTrainingShadow} from './state/training-shadow';
export {TRAINING_SHADOW_LOCK,mountTrainingShadowPanel} from './state/training-shadow-runtime';
export {reconstructTrainingsForBackup,prepareTrainingShadowBackup}
 from './state/training-shadow-backup';
export {TRAINING_COLD_REOPEN_KEY,parseTrainingColdTicket,
 prepareTrainingColdReopen,verifyTrainingColdReopen}
 from './state/training-shadow-cold-recovery';
export {classifyTrainingPlan,formatTrainingLocalDate,startOfTrainingWeek,totalTrainingMinutes}
 from './training/planning-core';
export {TRAINING_CATALOG_SCHEMA,TRAINING_GROUP_COUNTS,loadTrainingCatalog,loadTrainingGroup}
 from './training/catalog-loader';
export {installTrainingPlanningBridge} from './training/planning-runtime';
export {installTrainingCatalogBridge} from './training/catalog-runtime';
export {filterTrainingLibrary} from './training/library-filter';
export {findSimilarExercises,auditSimilarExercises} from './training/library-similarity';
export {installTrainingFilterBridge} from './training/library-filter-runtime';
export {summarizeStability} from './diagnostics/stability-core';
export {inspectStability,mountStability,installStabilityDiagnostics} from './diagnostics/stability-runtime';
export {captureRecoveryFrame,changedRecoveryAreas,equalRecoveryFrames,classifyRecoveryEvidence}
 from './domain/rally-recovery-evidence';
export {inspectJournalRecovery} from './domain/journal-recovery-inspector';
export {reportDeviceValidation,parseDeviceValidation,compareDeviceValidation}
 from './domain/multi-device-validation';
export {installMultiDeviceAPI,mountMultiDevicePanel};
export {mountRallyShadowPanel};
export {attackEfficiency,sideOutBreakPoint} from './domain/statistics';
export {wholePercent,tenthPercent,attackRate} from './domain/statistical-rates';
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
export {queryRallies,normalizeRallySearchFilters,SEARCH_FILTERS} from './state/analysis-query';
export {installAnalysisQueryBridge,mountAnalysisQueryPerformance};
export {normalizeAnalysisMatch,normalizeAnalysisZone} from './state/analysis-normalizer';
export {installAnalysisNormalizeBridge};
export {filterAnalysis,evaluateAnalysisContacts,calculateAnalysisPoints,
 inspectAnalysisCoverage,reconcileAnalysisPoints} from './state/analysis-operations';
export {installAnalysisOperationsBridge};
export {exportAnalysisCSV,escapeAnalysisCSVCell} from './state/analysis-export';
export {invalidateAnalysisIndex,inspectAnalysisIndexDiagnostics,MAX_INDEXED_CONTACTS}
 from './state/analysis-index';
export {installAnalysisExportBridge};
export {createReadOnlyRenderGate,installRenderMetricsBridge} from './state/render-performance';
export {renderDataEngineView} from './state/analysis-view';
export {installAnalysisViewBridge};
export {renderRallySearchView,catalogRallySearch} from './state/rally-search-view';
export {installRallySearchViewBridge};
export {installRallySearchControls,readRallySearchPresets,RALLY_SEARCH_PRESETS_KEY}
 from './state/rally-search-controls';
export {parseScoutingDraftHead,applyScoutingDraftSkill,applyScoutingDraftRating,
 cycleScoutingDraftRating,recentScoutingDraftCodes} from './state/scouting-speed-draft';
export {inspectScoutingSequence,MAX_SEQUENCE_CHARACTERS,MAX_SEQUENCE_CONTACTS}
 from './state/scouting-sequence-check';
export {installScoutingDraftBridge};
export {classifyScoutingPreflight} from './state/scouting-preflight';
export {installScoutingPreflightBridge};
export {inspectRegistrationConditions} from './domain/scout-registration-guard';
export {installRegistrationGuardBridge};
export {prepareNativeScoutingAction,inspectNativePreparation} from './domain/scout-action-preparation';
export {installScoutingPreparationBridge};
export {lexScoutingCode} from './domain/scout-code-lexer';
export {installScoutingLexerBridge};
export {scanSubzoneExtension,scanConeExtension,scanAdvancedExtension}
 from './domain/scout-grammar-extensions';
export {installScoutingExtensionsBridge};
export {resolveOwnScoutingPlayer} from './domain/scout-player-resolution';
export {installScoutPlayerResolverBridge};
export {buildScoutingActionBase,ownScoutingPlayerFields,opponentScoutingPlayerFields}
 from './domain/scout-action-builder';
export {installScoutActionBuilderBridge};
export {normalizeContactMetadata,buildScoutCodeV830} from './domain/scout-code-format';
export {installScoutCodeFormatBridge};
export {prepareScoutingCodeInput,finishScoutingCode} from './domain/scout-code-builder';
export {installScoutCodeBuilderBridge};
export {prepareContactRegistration} from './domain/scout-action-registration';
export {installScoutRegistrationBridge};
export {registerNativeScoutingAction} from './domain/scout-registration-lane';
export {installScoutRegistrationLane} from './domain/scout-registration-lane-runtime';
export {dispatchNativeDirectAction} from './domain/scout-direct-action-lane';
export {installScoutDirectActionLane} from './domain/scout-direct-action-runtime';
export {captureRallyEditorScope,isRallyEditorScopeCurrent,syncRallyEditorDraftCodes,
 changeRallyEditorDraft,prepareRallyCorrection} from './domain/rally-editor-lane';
export {installRallyEditorLane} from './domain/rally-editor-lane-runtime';
export {captureHistoricalRestoreTicket,isHistoricalRestoreTicketCurrent}
 from './domain/scout-historical-restore-gate';
export {installHistoricalRestoreLane} from './domain/scout-historical-restore-runtime';
export {executeNativeRallyCommand} from './domain/scout-rally-command-lane';
export {installRallyCommandLane} from './domain/scout-rally-command-runtime';
export {createLiveRallyController} from './domain/scout-rally-controller';
export {installLiveRallyController} from './domain/scout-rally-controller-runtime';
export {nativeSetTarget,nativeSetHasWinner,nativeCountWonSets,nativeRotateValues}
 from './domain/scout-native-score-rules';
export {installNativeScoreRules} from './domain/scout-native-score-rules-runtime';
export {nativeNextRotationNo,planNativePoint,planNativeUndo}
 from './domain/scout-native-rally-plan';
export {installNativeRallyPlan} from './domain/scout-native-rally-plan-runtime';
export {captureSharedMatchFrame,isSharedMatchFrameCurrent,selectSharedAnalysisMatch}
 from './state/shared-match-context';
export {installSharedMatchContext,readSharedMatch} from './state/shared-match-context-runtime';
export {listClosedRallyRefs,lastClosedRallyRef,listClosedRallies,
 projectRallyReviewRows,projectRecentRallies} from './state/shared-rally-timeline';
export {installSharedRallyTimeline} from './state/shared-rally-timeline-runtime';
export {installBootstrapCoordinator} from './state/bootstrap-coordinator';
export {inspectRuntimeHealth} from './state/runtime-health';
export {installRuntimeHealthBridge,mountRuntimeHealthPanel} from './state/runtime-health-runtime';
export {projectDataVolleyFields,readActionVideoTime,normalizeActionVideoTimestamp}
 from './domain/scout-action-metadata';
export {installScoutActionMetadataBridge};
export {normalizeScoutingActionBase} from './domain/scout-action-normalizer';
export {installScoutActionNormalizerBridge};
export {normalizeTacticalActionFields} from './domain/scout-action-tactical-fields';
export {installScoutTacticalFieldsBridge};
export {normalizeAdvancedScoutingFields} from './domain/scout-action-advanced-fields';
export {installScoutAdvancedFieldsBridge};
export {normalizeScoutingIdentityFields} from './domain/scout-action-identity-fields';
export {installScoutIdentityFieldsBridge};
export {normalizeScoutingMatchVideoContainer} from './domain/scout-match-video-container';
export {installScoutMatchVideoContainerBridge};
export {normalizeMatchVideoOverlay} from './domain/scout-match-video-overlay';
export {installMatchVideoOverlayBridge};
export {normalizeMatchManualResult} from './domain/scout-match-manual-result';
export {installMatchManualResultBridge};
export {normalizeRallyVideoBounds} from './domain/scout-rally-video-bounds';
export {installRallyVideoBoundsBridge};
export {normalizeMatchFinalizationFields} from './domain/scout-match-finalization-fields';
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
  ['installTrainingSessionBridge',()=>{ return installTrainingSessionBridge(window);}],
  ['installClipReadBridge',()=>{ return installClipReadBridge(window);}],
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
  ['installScoutRegistrationLane',()=>{ return installScoutRegistrationLane(window);}],
  ['installScoutDirectActionLane',()=>{ return installScoutDirectActionLane(window);}],
  ['installRallyEditorLane',()=>{ return installRallyEditorLane(window);}],
  ['installHistoricalRestoreLane',()=>{ return installHistoricalRestoreLane(window);}],
  ['installRallyCommandLane',()=>{ return installRallyCommandLane(window);}],
  ['installLiveRallyController',()=>{ return installLiveRallyController(window);}],
  ['installNativeScoreRules',()=>{ return installNativeScoreRules(window);}],
 ]);
 runStartupGroup(window,'match-context',[
  ['installScoutMatchSummary',()=>{ return installScoutMatchSummary(window);}],
  ['installScoutMatchState',()=>{ return installScoutMatchState(window);}],
  ['installScoutRecordNormalization',()=>{ return installScoutRecordNormalization(window);}],
  ['installScoutAnalytics',()=>{ return installScoutAnalytics(window);}],
  ['installScoutTacticalQueries',()=>{ return installScoutTacticalQueries(window);}],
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
