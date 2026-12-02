import {
  getEntity,
  getEntityById,
  getEntitiesByFilter,
  createEntity,
  updateEntity,
  deleteEntity,
} from '../api/client';
import type { WorkflowQuery } from '../api/workflow.types';
import type { Workshop } from '../types/entities';

const TABLE = 'GestionTallerProd_workshop';

export const WorkshopService = {
  getAll: (query?: WorkflowQuery) => getEntity<Workshop>(TABLE, query),
  getById: (id: string) => getEntityById<Workshop>(TABLE, id),
  getByFilter: (arrayFilter: Array<Record<string, unknown>>) =>
    getEntitiesByFilter<Workshop>(TABLE, arrayFilter),
  create: (data: Partial<Workshop>) =>
    createEntity<Workshop>(TABLE, data as Record<string, unknown>),
  update: (id: string, data: Partial<Workshop>) =>
    updateEntity<Workshop>(TABLE, id, data as Record<string, unknown>),
  remove: (id: string) => deleteEntity(TABLE, id),
};
