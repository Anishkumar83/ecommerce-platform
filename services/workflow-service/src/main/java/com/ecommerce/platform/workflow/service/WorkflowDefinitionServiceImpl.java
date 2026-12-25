package com.ecommerce.platform.workflow.service;

import com.ecommerce.platform.data.pagination.PageResult;
import com.ecommerce.platform.workflow.constants.ReferenceIdPrefix;
import com.ecommerce.platform.workflow.constants.WorkflowConstants;
import com.ecommerce.platform.workflow.domain.WorkflowDefinition;
import com.ecommerce.platform.workflow.dto.request.CreateWorkflowDefinitionRequest;
import com.ecommerce.platform.workflow.dto.request.CreateWorkflowVersionRequest;
import com.ecommerce.platform.workflow.dto.request.PublishWorkflowDefinitionRequest;
import com.ecommerce.platform.workflow.dto.request.RetireWorkflowDefinitionRequest;
import com.ecommerce.platform.workflow.dto.request.SaveWorkflowDefinitionRequest;
import com.ecommerce.platform.workflow.dto.request.UpdateWorkflowDefinitionRequest;
import com.ecommerce.platform.workflow.dto.request.ValidateWorkflowDefinitionRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowDefinitionDetailRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowDefinitionSearchRequest;
import com.ecommerce.platform.workflow.dto.request.WorkflowDefinitionVersionsRequest;
import com.ecommerce.platform.workflow.dto.response.PageDto;
import com.ecommerce.platform.workflow.dto.response.WorkflowDefinitionResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowDefinitionSummaryResponse;
import com.ecommerce.platform.workflow.dto.response.WorkflowValidationResponse;
import com.ecommerce.platform.workflow.engine.WorkflowValidator;
import com.ecommerce.platform.workflow.exception.WorkflowDefinitionNotFoundException;
import com.ecommerce.platform.workflow.exception.WorkflowValidationException;
import com.ecommerce.platform.workflow.model.config.StateConfig;
import com.ecommerce.platform.workflow.model.config.WorkflowConfig;
import com.ecommerce.platform.workflow.repository.WorkflowDefinitionRepository;
import com.ecommerce.platform.workflow.util.JsonConverter;
import com.ecommerce.platform.workflow.util.ReferenceIdGenerator;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Setter
@NoArgsConstructor
public class WorkflowDefinitionServiceImpl implements WorkflowDefinitionService {

    private WorkflowDefinitionRepository workflowDefinitionRepository;
    private WorkflowValidator workflowValidator;

    @Override
    @Transactional
    public WorkflowDefinitionResponse createDefinition(CreateWorkflowDefinitionRequest request) {
        log.info("Creating workflow definition [code='{}', name='{}']", request.getWorkflowCode(), request.getWorkflowName());

        String workflowCode = request.getWorkflowCode().trim();

        // Check if an open draft already exists for this workflowCode
        Optional<WorkflowDefinition> existingDraft = workflowDefinitionRepository.findDraftByWorkflowCode(workflowCode);
        if (existingDraft.isPresent()) {
            throw new WorkflowValidationException("A draft version " + existingDraft.get().getVersion() +
                    " already exists for workflow '" + workflowCode + "'. Update or publish the existing draft before creating a new one.", List.of());
        }

        WorkflowConfig config = request.getConfiguration();
        if (config == null) {
            config = WorkflowConfig.builder()
                    .workflowCode(workflowCode)
                    .workflowName(request.getWorkflowName().trim())
                    .description(request.getDescription())
                    .build();
        } else {
            config.setWorkflowCode(workflowCode);
            config.setWorkflowName(request.getWorkflowName().trim());
            if (request.getDescription() != null) {
                config.setDescription(request.getDescription());
            }
        }

        // Determine next version safely
        long nextVersion = workflowDefinitionRepository.findMaxVersionByWorkflowCode(workflowCode)
                .map(v -> v + 1)
                .orElse(1L);
        config.setVersion(nextVersion);

        String refId = ReferenceIdGenerator.generate(ReferenceIdPrefix.WORKFLOW_DEFINITION);
        String actor = request.getActor() != null ? request.getActor() : WorkflowConstants.SYSTEM_USER;
        Instant now = Instant.now();

        recordAudit(config, "CREATED", actor, "Created workflow definition draft v" + nextVersion);

        WorkflowDefinition def = WorkflowDefinition.builder()
                .referenceId(refId)
                .workflowCode(workflowCode)
                .workflowName(request.getWorkflowName().trim())
                .description(request.getDescription())
                .version(nextVersion)
                .statusCode(WorkflowConstants.DEF_STATUS_DRAFT)
                .activeCode(WorkflowConstants.ACTIVE)
                .configurationJson(JsonConverter.toJson(config))
                .createdBy(actor)
                .createdAt(now)
                .updatedBy(actor)
                .updatedAt(now)
                .build();

        def = workflowDefinitionRepository.save(def);
        log.info("WORKFLOW_DEF_AUDIT: action=CREATED, code={}, version={}, refId={}, actor={}", def.getWorkflowCode(), def.getVersion(), def.getReferenceId(), actor);

        return mapToResponse(def, config);
    }

    @Override
    @Transactional
    public WorkflowDefinitionResponse updateDefinition(UpdateWorkflowDefinitionRequest request) {
        log.info("Updating workflow definition [refId='{}']", request.getReferenceId());

        WorkflowDefinition def = workflowDefinitionRepository.findByReferenceId(request.getReferenceId())
                .orElseThrow(() -> new WorkflowDefinitionNotFoundException("Workflow definition not found: " + request.getReferenceId()));

        // Enforce published-version immutability
        if (WorkflowConstants.DEF_STATUS_PUBLISHED.equalsIgnoreCase(def.getStatusCode())
                || WorkflowConstants.DEF_STATUS_ACTIVE.equalsIgnoreCase(def.getStatusCode())) {
            throw new WorkflowValidationException("Published workflow definitions are immutable. Version " +
                    def.getVersion() + " cannot be modified in place. Create a new draft version to make changes.", List.of());
        }

        if (WorkflowConstants.DEF_STATUS_RETIRED.equalsIgnoreCase(def.getStatusCode())) {
            throw new WorkflowValidationException("Cannot update retired workflow definition", List.of());
        }

        WorkflowConfig config = request.getConfiguration();
        if (request.getWorkflowName() != null && !request.getWorkflowName().isBlank()) {
            def.setWorkflowName(request.getWorkflowName().trim());
            if (config != null) config.setWorkflowName(request.getWorkflowName().trim());
        }
        if (request.getDescription() != null) {
            def.setDescription(request.getDescription());
            if (config != null) config.setDescription(request.getDescription());
        }

        String actor = request.getActor() != null ? request.getActor() : WorkflowConstants.SYSTEM_USER;

        if (config != null) {
            config.setWorkflowCode(def.getWorkflowCode());
            config.setVersion(def.getVersion());
            recordAudit(config, "DRAFT_UPDATED", actor, "Updated draft configuration v" + def.getVersion());
            def.setConfigurationJson(JsonConverter.toJson(config));
        }

        def.setUpdatedBy(actor);
        def.setUpdatedAt(Instant.now());

        workflowDefinitionRepository.update(def);
        log.info("WORKFLOW_DEF_AUDIT: action=DRAFT_UPDATED, code={}, version={}, refId={}, actor={}", def.getWorkflowCode(), def.getVersion(), def.getReferenceId(), actor);

        return mapToResponse(def, config != null ? config : JsonConverter.fromJson(def.getConfigurationJson(), WorkflowConfig.class));
    }

    @Override
    @Transactional
    public WorkflowDefinitionResponse saveDefinition(SaveWorkflowDefinitionRequest request) {
        log.info("Saving workflow definition [code='{}', refId='{}']", request.getWorkflowCode(), request.getReferenceId());

        if (request.getReferenceId() != null && !request.getReferenceId().isBlank()) {
            UpdateWorkflowDefinitionRequest updateReq = UpdateWorkflowDefinitionRequest.builder()
                    .referenceId(request.getReferenceId())
                    .workflowName(request.getWorkflowName())
                    .description(request.getDescription())
                    .configuration(request.getConfiguration())
                    .actor(request.getActor())
                    .build();
            return updateDefinition(updateReq);
        }

        // Check if an uncommitted draft already exists for this workflowCode
        Optional<WorkflowDefinition> existingDraft = workflowDefinitionRepository.findDraftByWorkflowCode(request.getWorkflowCode().trim());
        if (existingDraft.isPresent()) {
            UpdateWorkflowDefinitionRequest updateReq = UpdateWorkflowDefinitionRequest.builder()
                    .referenceId(existingDraft.get().getReferenceId())
                    .workflowName(request.getWorkflowName())
                    .description(request.getDescription())
                    .configuration(request.getConfiguration())
                    .actor(request.getActor())
                    .build();
            return updateDefinition(updateReq);
        }

        // Otherwise create as new definition
        CreateWorkflowDefinitionRequest createReq = CreateWorkflowDefinitionRequest.builder()
                .workflowCode(request.getWorkflowCode().trim())
                .workflowName(request.getWorkflowName())
                .description(request.getDescription())
                .configuration(request.getConfiguration())
                .actor(request.getActor())
                .build();
        return createDefinition(createReq);
    }

    @Override
    @Transactional
    public WorkflowDefinitionResponse publishDefinition(PublishWorkflowDefinitionRequest request) {
        log.info("Publishing workflow definition [refId='{}']", request.getReferenceId());

        WorkflowDefinition def = workflowDefinitionRepository.findByReferenceId(request.getReferenceId())
                .orElseThrow(() -> new WorkflowDefinitionNotFoundException("Workflow definition not found: " + request.getReferenceId()));

        if (WorkflowConstants.DEF_STATUS_RETIRED.equalsIgnoreCase(def.getStatusCode())) {
            throw new WorkflowValidationException("Cannot publish a retired workflow definition", List.of());
        }

        if (WorkflowConstants.DEF_STATUS_PUBLISHED.equalsIgnoreCase(def.getStatusCode())
                || WorkflowConstants.DEF_STATUS_ACTIVE.equalsIgnoreCase(def.getStatusCode())) {
            log.info("Workflow definition {} is already published", def.getReferenceId());
            WorkflowConfig config = JsonConverter.fromJson(def.getConfigurationJson(), WorkflowConfig.class);
            return mapToResponse(def, config);
        }

        WorkflowConfig config = JsonConverter.fromJson(def.getConfigurationJson(), WorkflowConfig.class);
        WorkflowValidationResponse validation = workflowValidator.validate(config);

        if (!validation.isValid()) {
            throw new WorkflowValidationException("Cannot publish invalid workflow definition", validation.getErrors());
        }

        String actor = request.getActor() != null ? request.getActor() : WorkflowConstants.SYSTEM_USER;
        recordAudit(config, "PUBLISHED", actor, "Published workflow definition v" + def.getVersion());

        def.setStatusCode(WorkflowConstants.DEF_STATUS_PUBLISHED);
        def.setActiveCode(WorkflowConstants.ACTIVE);
        def.setConfigurationJson(JsonConverter.toJson(config));
        def.setUpdatedBy(actor);
        def.setUpdatedAt(Instant.now());

        workflowDefinitionRepository.update(def);
        log.info("WORKFLOW_DEF_AUDIT: action=PUBLISHED, code={}, version={}, refId={}, actor={}", def.getWorkflowCode(), def.getVersion(), def.getReferenceId(), actor);

        return mapToResponse(def, config);
    }

    @Override
    @Transactional
    public WorkflowDefinitionResponse retireDefinition(RetireWorkflowDefinitionRequest request) {
        log.info("Retiring/inactivating workflow definition [refId='{}', code='{}', ver={}]", request.getReferenceId(), request.getWorkflowCode(), request.getVersion());

        String actor = request.getActor() != null ? request.getActor() : WorkflowConstants.SYSTEM_USER;

        if (request.getReferenceId() != null && !request.getReferenceId().isBlank()) {
            WorkflowDefinition def = workflowDefinitionRepository.findByReferenceId(request.getReferenceId())
                    .orElseThrow(() -> new WorkflowDefinitionNotFoundException("Workflow definition not found: " + request.getReferenceId()));
            return inactivateSingleDefinition(def, actor, request.getReason());
        } else if (request.getWorkflowCode() != null && request.getVersion() != null) {
            WorkflowDefinition def = workflowDefinitionRepository.findByWorkflowCodeAndVersion(request.getWorkflowCode(), request.getVersion())
                    .orElseThrow(() -> new WorkflowDefinitionNotFoundException("Workflow definition not found: " + request.getWorkflowCode() + " v" + request.getVersion()));
            return inactivateSingleDefinition(def, actor, request.getReason());
        } else if (request.getWorkflowCode() != null && !request.getWorkflowCode().isBlank()) {
            List<WorkflowDefinition> versions = workflowDefinitionRepository.findVersionsByWorkflowCode(request.getWorkflowCode().trim());
            if (versions.isEmpty()) {
                throw new WorkflowDefinitionNotFoundException("Workflow definition not found for code: " + request.getWorkflowCode());
            }
            WorkflowDefinition lastDef = null;
            for (WorkflowDefinition d : versions) {
                if (!WorkflowConstants.DEF_STATUS_RETIRED.equalsIgnoreCase(d.getStatusCode()) || WorkflowConstants.ACTIVE.equalsIgnoreCase(d.getActiveCode())) {
                    inactivateSingleDefinition(d, actor, request.getReason());
                    lastDef = d;
                }
            }
            if (lastDef == null) {
                lastDef = versions.get(0);
            }
            WorkflowConfig config = JsonConverter.fromJson(lastDef.getConfigurationJson(), WorkflowConfig.class);
            return mapToResponse(lastDef, config);
        } else {
            throw new IllegalArgumentException("Must provide referenceId, (workflowCode and version), or workflowCode");
        }
    }

    private WorkflowDefinitionResponse inactivateSingleDefinition(WorkflowDefinition def, String actor, String reason) {
        WorkflowConfig config = JsonConverter.fromJson(def.getConfigurationJson(), WorkflowConfig.class);

        if (WorkflowConstants.DEF_STATUS_RETIRED.equalsIgnoreCase(def.getStatusCode()) && WorkflowConstants.INACTIVE.equalsIgnoreCase(def.getActiveCode())) {
            return mapToResponse(def, config);
        }

        String details = "Inactivated workflow definition v" + def.getVersion() + (reason != null ? ": " + reason : "");
        recordAudit(config, "RETIRED", actor, details);

        def.setStatusCode(WorkflowConstants.DEF_STATUS_RETIRED);
        def.setActiveCode(WorkflowConstants.INACTIVE);
        def.setConfigurationJson(JsonConverter.toJson(config));
        def.setUpdatedBy(actor);
        def.setUpdatedAt(Instant.now());

        workflowDefinitionRepository.update(def);
        log.info("WORKFLOW_DEF_AUDIT: action=RETIRED, code={}, version={}, refId={}, actor={}", def.getWorkflowCode(), def.getVersion(), def.getReferenceId(), actor);

        return mapToResponse(def, config);
    }

    @Override
    @Transactional
    public WorkflowDefinitionResponse createVersion(CreateWorkflowVersionRequest request) {
        log.info("Creating new workflow version for code='{}' [baseRefId='{}']", request.getWorkflowCode(), request.getReferenceId());

        String workflowCode = request.getWorkflowCode().trim();

        // Check if an open draft already exists
        Optional<WorkflowDefinition> existingDraft = workflowDefinitionRepository.findDraftByWorkflowCode(workflowCode);
        if (existingDraft.isPresent()) {
            throw new WorkflowValidationException("A draft version " + existingDraft.get().getVersion() +
                    " already exists for workflow '" + workflowCode + "'. Please publish or discard the current draft before creating another version.", List.of());
        }

        WorkflowDefinition baseDef;
        if (request.getReferenceId() != null && !request.getReferenceId().isBlank()) {
            baseDef = workflowDefinitionRepository.findByReferenceId(request.getReferenceId())
                    .orElseThrow(() -> new WorkflowDefinitionNotFoundException("Base workflow definition not found: " + request.getReferenceId()));
        } else {
            baseDef = workflowDefinitionRepository.findLatestActiveByWorkflowCode(workflowCode)
                    .orElseThrow(() -> new WorkflowDefinitionNotFoundException("No published version found to branch from for workflow: " + workflowCode));
        }

        long nextVersion = workflowDefinitionRepository.findMaxVersionByWorkflowCode(workflowCode)
                .map(v -> v + 1)
                .orElse(1L);

        WorkflowConfig baseConfig = JsonConverter.fromJson(baseDef.getConfigurationJson(), WorkflowConfig.class);
        if (baseConfig == null) {
            baseConfig = WorkflowConfig.builder()
                    .workflowCode(workflowCode)
                    .workflowName(baseDef.getWorkflowName())
                    .build();
        }
        baseConfig.setVersion(nextVersion);

        String actor = request.getActor() != null ? request.getActor() : WorkflowConstants.SYSTEM_USER;
        recordAudit(baseConfig, "NEW_VERSION_CREATED", actor, "Created draft v" + nextVersion + " branched from v" + baseDef.getVersion());

        String refId = ReferenceIdGenerator.generate(ReferenceIdPrefix.WORKFLOW_DEFINITION);
        Instant now = Instant.now();

        WorkflowDefinition newVersionDef = WorkflowDefinition.builder()
                .referenceId(refId)
                .workflowCode(workflowCode)
                .workflowName(baseDef.getWorkflowName())
                .description(request.getDescription() != null ? request.getDescription() : baseDef.getDescription())
                .version(nextVersion)
                .statusCode(WorkflowConstants.DEF_STATUS_DRAFT)
                .activeCode(WorkflowConstants.ACTIVE)
                .configurationJson(JsonConverter.toJson(baseConfig))
                .createdBy(actor)
                .createdAt(now)
                .updatedBy(actor)
                .updatedAt(now)
                .build();

        newVersionDef = workflowDefinitionRepository.save(newVersionDef);
        log.info("WORKFLOW_DEF_AUDIT: action=NEW_VERSION_CREATED, code={}, version={}, refId={}, baseVersion={}, actor={}",
                workflowCode, nextVersion, refId, baseDef.getVersion(), actor);

        return mapToResponse(newVersionDef, baseConfig);
    }

    @Override
    public List<WorkflowDefinitionSummaryResponse> getVersions(WorkflowDefinitionVersionsRequest request) {
        log.info("Getting all versions for workflowCode='{}'", request.getWorkflowCode());
        List<WorkflowDefinition> versions = workflowDefinitionRepository.findVersionsByWorkflowCode(request.getWorkflowCode().trim());
        return versions.stream().map(this::mapToSummary).collect(Collectors.toList());
    }

    @Override
    public WorkflowValidationResponse validateDefinition(ValidateWorkflowDefinitionRequest request) {
        WorkflowConfig config = request.getConfiguration();
        if (config == null && request.getReferenceId() != null) {
            WorkflowDefinition def = workflowDefinitionRepository.findByReferenceId(request.getReferenceId())
                    .orElseThrow(() -> new WorkflowDefinitionNotFoundException("Workflow definition not found: " + request.getReferenceId()));
            config = JsonConverter.fromJson(def.getConfigurationJson(), WorkflowConfig.class);
        }
        return workflowValidator.validate(config);
    }

    @Override
    public WorkflowDefinitionResponse getDefinition(WorkflowDefinitionDetailRequest request) {
        WorkflowDefinition def;
        if (request.getReferenceId() != null && !request.getReferenceId().isBlank()) {
            def = workflowDefinitionRepository.findByReferenceId(request.getReferenceId())
                    .orElseThrow(() -> new WorkflowDefinitionNotFoundException("Workflow definition not found for refId: " + request.getReferenceId()));
        } else if (request.getWorkflowCode() != null && request.getVersion() != null) {
            def = workflowDefinitionRepository.findByWorkflowCodeAndVersion(request.getWorkflowCode(), request.getVersion())
                    .orElseThrow(() -> new WorkflowDefinitionNotFoundException("Workflow definition not found: " + request.getWorkflowCode() + " v" + request.getVersion()));
        } else if (request.getWorkflowCode() != null) {
            def = workflowDefinitionRepository.findLatestActiveByWorkflowCode(request.getWorkflowCode())
                    .orElseThrow(() -> new WorkflowDefinitionNotFoundException("No active workflow definition found for: " + request.getWorkflowCode()));
        } else if (request.getId() != null) {
            def = workflowDefinitionRepository.findById(request.getId())
                    .orElseThrow(() -> new WorkflowDefinitionNotFoundException("Workflow definition not found for id: " + request.getId()));
        } else {
            throw new IllegalArgumentException("Must provide referenceId, workflowCode, or id");
        }

        WorkflowConfig config = JsonConverter.fromJson(def.getConfigurationJson(), WorkflowConfig.class);
        return mapToResponse(def, config);
    }

    @Override
    public PageDto<WorkflowDefinitionSummaryResponse> searchDefinitions(WorkflowDefinitionSearchRequest request) {
        PageResult<WorkflowDefinition> result = workflowDefinitionRepository.search(request);
        List<WorkflowDefinitionSummaryResponse> summaries = result.getContent().stream()
                .map(this::mapToSummary)
                .collect(Collectors.toList());

        return PageDto.of(summaries, result.getPage(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    @Override
    public Map<String, Object> getDefinitionStats() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("total", workflowDefinitionRepository.countTotal());
        stats.put("active", workflowDefinitionRepository.countByActiveCode(WorkflowConstants.ACTIVE));
        stats.put("published", workflowDefinitionRepository.countByStatusCode(WorkflowConstants.DEF_STATUS_PUBLISHED));
        stats.put("draft", workflowDefinitionRepository.countByStatusCode(WorkflowConstants.DEF_STATUS_DRAFT));
        return stats;
    }

    @SuppressWarnings("unchecked")
    private void recordAudit(WorkflowConfig config, String action, String actor, String details) {
        if (config == null) return;
        if (config.getMetadata() == null) {
            config.setMetadata(new HashMap<>());
        }
        Object trailObj = config.getMetadata().get("auditTrail");
        List<Map<String, Object>> auditTrail;
        if (trailObj instanceof List<?>) {
            auditTrail = (List<Map<String, Object>>) trailObj;
        } else {
            auditTrail = new ArrayList<>();
            config.getMetadata().put("auditTrail", auditTrail);
        }
        Map<String, Object> entry = new HashMap<>();
        entry.put("action", action);
        entry.put("actor", actor != null ? actor : WorkflowConstants.SYSTEM_USER);
        entry.put("timestamp", Instant.now().toString());
        if (details != null) {
            entry.put("details", details);
        }
        auditTrail.add(entry);
    }

    private WorkflowDefinitionResponse mapToResponse(WorkflowDefinition def, WorkflowConfig config) {
        int totalStates = config != null && config.getStates() != null ? config.getStates().size() : 0;
        int totalTransitions = 0;
        if (config != null && config.getStates() != null) {
            for (StateConfig s : config.getStates()) {
                if (s.getTransitions() != null) {
                    totalTransitions += s.getTransitions().size();
                }
            }
        }

        return WorkflowDefinitionResponse.builder()
                .id(def.getId())
                .referenceId(def.getReferenceId())
                .workflowCode(def.getWorkflowCode())
                .workflowName(def.getWorkflowName())
                .description(def.getDescription())
                .version(def.getVersion())
                .statusCode(def.getStatusCode())
                .activeCode(def.getActiveCode())
                .configuration(config)
                .totalStates(totalStates)
                .totalTransitions(totalTransitions)
                .createdBy(def.getCreatedBy())
                .createdAt(def.getCreatedAt())
                .updatedBy(def.getUpdatedBy())
                .updatedAt(def.getUpdatedAt())
                .build();
    }

    private WorkflowDefinitionSummaryResponse mapToSummary(WorkflowDefinition def) {
        WorkflowConfig config = JsonConverter.fromJson(def.getConfigurationJson(), WorkflowConfig.class);
        int totalStates = config != null && config.getStates() != null ? config.getStates().size() : 0;
        String initialState = config != null ? config.getInitialState() : null;

        return WorkflowDefinitionSummaryResponse.builder()
                .id(def.getId())
                .referenceId(def.getReferenceId())
                .workflowCode(def.getWorkflowCode())
                .workflowName(def.getWorkflowName())
                .description(def.getDescription())
                .version(def.getVersion())
                .statusCode(def.getStatusCode())
                .activeCode(def.getActiveCode())
                .totalStates(totalStates)
                .initialState(initialState)
                .createdBy(def.getCreatedBy())
                .createdAt(def.getCreatedAt())
                .updatedAt(def.getUpdatedAt())
                .build();
    }
}
