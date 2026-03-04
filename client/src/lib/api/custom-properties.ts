// Custom Properties API — backed by Convex
import { ConvexReactClient } from 'convex/react';
import { anyApi } from 'convex/server';
import type { CustomProperty } from '@/lib/types/project-tasks';

const convexUrl = import.meta.env.VITE_CONVEX_URL!;
const convex = new ConvexReactClient(convexUrl);

const propsApi = {
  getCustomProperties: anyApi.customProperties.getCustomProperties,
  createCustomProperty: anyApi.customProperties.createCustomProperty,
  updateCustomProperty: anyApi.customProperties.updateCustomProperty,
  deleteCustomProperty: anyApi.customProperties.deleteCustomProperty,
  setCustomValue: anyApi.customProperties.setCustomValue,
  deleteCustomValue: anyApi.customProperties.deleteCustomValue,
};

export async function getCustomProperties(projectId: string): Promise<CustomProperty[]> {
  const data = await convex.query(propsApi.getCustomProperties, { project_id: projectId });
  return (data ?? []) as CustomProperty[];
}

export async function createCustomProperty(
  projectId: string,
  property: Omit<CustomProperty, 'id' | 'project_id' | 'created_at'>
): Promise<CustomProperty> {
  const id = await convex.mutation(propsApi.createCustomProperty, {
    project_id: projectId,
    property_name: property.property_name,
    property_type: property.property_type,
    property_options: property.property_options,
    display_order: property.display_order,
    is_required: property.is_required,
  } as any) as string;
  return { _id: id, id, project_id: projectId, ...property } as any;
}

export async function updateCustomProperty(propertyId: string, updates: Partial<CustomProperty>): Promise<CustomProperty> {
  await convex.mutation(propsApi.updateCustomProperty, {
    id: propertyId as any,
    property_name: updates.property_name,
    property_type: updates.property_type,
    property_options: updates.property_options,
    display_order: updates.display_order,
    is_required: updates.is_required,
  } as any);
  return { id: propertyId, ...updates } as CustomProperty;
}

export async function deleteCustomProperty(propertyId: string): Promise<void> {
  await convex.mutation(propsApi.deleteCustomProperty, { id: propertyId as any });
}

export async function setCustomPropertyValue(
  taskId: string,
  propertyId: string,
  value: any,
  propertyType: string
): Promise<void> {
  const args: any = {
    task_id: taskId as any,
    property_id: propertyId as any,
  };

  switch (propertyType) {
    case 'text':
    case 'url':
      args.value_text = value;
      break;
    case 'number':
      args.value_number = value;
      break;
    case 'date':
      args.value_date = value;
      break;
    case 'boolean':
      args.value_boolean = value;
      break;
    case 'tags':
    case 'dropdown':
    case 'media':
      args.value_array = Array.isArray(value) ? value : (value ? [value] : []);
      break;
    default:
      args.value_text = value;
  }

  await convex.mutation(propsApi.setCustomValue, args);
}

export async function deleteCustomPropertyValue(taskId: string, propertyId: string): Promise<void> {
  await convex.mutation(propsApi.deleteCustomValue, {
    task_id: taskId as any,
    property_id: propertyId as any,
  });
}
