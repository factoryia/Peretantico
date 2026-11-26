import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { isServiceCustomerProfile } from "./profiles.helpers";

function normalizePhoneDigits(input: string): string {
  return (input ?? "").replace(/[^\d+]/g, "").trim();
}

function canonicalPhoneNumber(raw: string): string {
  const t = normalizePhoneDigits(raw);
  const noPlus = t.replace(/^\+/, "");
  const digits = noPlus.replace(/\D/g, "");
  if (!digits) return t;
  if (digits.length === 10 && digits.startsWith("3")) return `+57${digits}`;
  if (digits.length === 12 && digits.startsWith("57")) return `+${digits}`;
  if (t.startsWith("+")) return t;
  return digits;
}

function phoneVariants(raw: string): string[] {
  const t = normalizePhoneDigits(raw);
  if (!t) return [];

  const noPlus = t.replace(/^\+/, "");
  const digitsOnly = noPlus.replace(/\D/g, "");

  const variants = new Set<string>();
  variants.add(t);
  variants.add(noPlus);
  if (digitsOnly) variants.add(digitsOnly);

  if (digitsOnly.length === 10 && digitsOnly.startsWith("3")) {
    variants.add(`+57${digitsOnly}`);
    variants.add(`57${digitsOnly}`);
  }

  if (digitsOnly.length === 12 && digitsOnly.startsWith("57")) {
    variants.add(`+${digitsOnly}`);
    variants.add(digitsOnly.slice(2));
  }

  return Array.from(variants).filter(Boolean);
}

export const list = query({
  args: {
    customersOnly: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const profiles = await ctx.db.query("profiles").collect();

    const distributorUserIds = args.customersOnly
      ? new Set(
          (await ctx.db.query("distributors").collect())
            .map((row) => row.userId)
            .filter((id): id is NonNullable<typeof id> => !!id)
        )
      : null;

    // Fetch roles for each profile
    const profilesWithRoles = await Promise.all(
      profiles.map(async (profile) => {
        const userRoles = profile.userId
          ? await ctx.db
              .query("userRoles")
              .withIndex("by_user", (q) => q.eq("userId", profile.userId!))
              .collect()
          : [];

        const roles = await Promise.all(
          userRoles.map((ur) => ctx.db.get(ur.roleId))
        );

        const roleNames = roles.filter((r) => r !== null).map((r) => r!.name);

        return {
          ...profile,
          roles: roleNames,
        };
      })
    );

    if (!args.customersOnly) {
      return profilesWithRoles;
    }

    return profilesWithRoles.filter((profile) =>
      isServiceCustomerProfile({
        roles: profile.roles,
        linkedToDistributor: !!profile.userId && distributorUserIds!.has(profile.userId),
      })
    );
  },
});

export const getMe = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const authUser = await ctx.db.get(userId);
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .first();

    const userRoles = await ctx.db
      .query("userRoles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const roles = await Promise.all(
      userRoles.map((ur) => ctx.db.get(ur.roleId))
    );

    const displayName =
      profile?.fullName?.trim() || authUser?.name?.trim() || "";

    return {
      ...profile,
      userId,
      fullName: displayName,
      roles: roles.filter((r) => r !== null),
    };
  },
});

export const get = query({
  args: { id: v.id("profiles") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const updateMe = mutation({
  args: {
    fullName: v.optional(v.string()),
    documentType: v.optional(v.string()),
    documentNumber: v.optional(v.string()),
    phoneNumber: v.optional(v.string()),
    address: v.optional(v.string()),
    birthDate: v.optional(v.string()),
    gender: v.optional(v.string()),
    documentStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .first();

    if (!profile) throw new Error("Profile not found");

    await ctx.db.patch(profile._id, args);
  },
});

async function collectBotApplicantsForProfile(
  ctx: MutationCtx,
  profileId: Id<"profiles">,
  phoneNumber: string
) {
  const byId = new Map<Id<"botApplicants">, { _id: Id<"botApplicants">; contactId: string }>();
  const add = (rows: Array<{ _id: Id<"botApplicants">; contactId: string }>) => {
    for (const row of rows) byId.set(row._id, row);
  };

  add(
    await ctx.db
      .query("botApplicants")
      .withIndex("by_profile", (q) => q.eq("profileId", profileId))
      .collect()
  );

  for (const variant of phoneVariants(phoneNumber)) {
    add(
      await ctx.db
        .query("botApplicants")
        .withIndex("by_phone", (q) => q.eq("phoneNumber", variant))
        .collect()
    );
    add(
      await ctx.db
        .query("botApplicants")
        .withIndex("by_contact", (q) => q.eq("contactId", variant))
        .collect()
    );
  }

  return Array.from(byId.values());
}

async function deleteRequestTree(ctx: MutationCtx, requestId: Id<"requests">) {
  const requestData = await ctx.db
    .query("requestData")
    .withIndex("by_request", (q) => q.eq("requestId", requestId))
    .collect();
  for (const row of requestData) {
    await ctx.db.delete(row._id);
  }

  const attachments = await ctx.db
    .query("attachments")
    .withIndex("by_request", (q) => q.eq("requestId", requestId))
    .collect();
  for (const row of attachments) {
    await ctx.db.delete(row._id);
  }

  const paymentLinks = await ctx.db
    .query("paymentRequests")
    .withIndex("by_request", (q) => q.eq("requestId", requestId))
    .collect();
  for (const row of paymentLinks) {
    await ctx.db.delete(row._id);
  }

  const shareLinks = await ctx.db
    .query("requestShareLinks")
    .withIndex("by_request", (q) => q.eq("requestId", requestId))
    .collect();
  for (const row of shareLinks) {
    await ctx.db.delete(row._id);
  }

  await ctx.db.delete(requestId);
}

async function deleteContactInbox(ctx: MutationCtx, contactId: string) {
  const conversations = await ctx.db
    .query("conversations")
    .withIndex("by_contact", (q) => q.eq("contactId", contactId))
    .collect();
  for (const row of conversations) {
    await ctx.db.delete(row._id);
  }

  const sessions = await ctx.db
    .query("botSessions")
    .withIndex("by_contact", (q) => q.eq("contactId", contactId))
    .collect();
  for (const row of sessions) {
    await ctx.db.delete(row._id);
  }

  const handoffs = await ctx.db
    .query("ycloudHandoffs")
    .withIndex("by_contact", (q) => q.eq("contactId", contactId))
    .collect();
  for (const row of handoffs) {
    await ctx.db.delete(row._id);
  }

  await ctx.scheduler.runAfter(0, internal.conversationState.purgeContactMessages, {
    contactId,
  });
}

export const remove = mutation({
  args: { id: v.id("profiles") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("No autorizado");

    const profile = await ctx.db.get(args.id);
    if (!profile) throw new ConvexError("Cliente no encontrado");

    if (profile.userId) {
      const userRoles = await ctx.db
        .query("userRoles")
        .withIndex("by_user", (q) => q.eq("userId", profile.userId!))
        .collect();
      const roles = (
        await Promise.all(userRoles.map((row) => ctx.db.get(row.roleId)))
      )
        .filter((role) => role !== null)
        .map((role) => role.name);
      const linkedDistributor = await ctx.db
        .query("distributors")
        .withIndex("by_userId", (q) => q.eq("userId", profile.userId!))
        .first();
      if (
        !isServiceCustomerProfile({
          roles,
          linkedToDistributor: !!linkedDistributor,
        })
      ) {
        throw new ConvexError("No se puede eliminar un usuario del equipo.");
      }
    }

    const applicants = await collectBotApplicantsForProfile(
      ctx,
      args.id,
      profile.phoneNumber
    );
    const contactIds = new Set<string>(
      applicants.map((row) => row.contactId).filter(Boolean)
    );
    for (const variant of phoneVariants(profile.phoneNumber)) {
      contactIds.add(variant);
    }

    const requests = await ctx.db
      .query("requests")
      .withIndex("by_applicant", (q) => q.eq("applicantId", args.id))
      .collect();
    for (const request of requests) {
      await deleteRequestTree(ctx, request._id);
    }

    for (const contactId of contactIds) {
      await deleteContactInbox(ctx, contactId);
    }

    const leftoverSessions = await ctx.db
      .query("botSessions")
      .withIndex("by_profile", (q) => q.eq("profileId", args.id))
      .collect();
    for (const session of leftoverSessions) {
      await ctx.db.delete(session._id);
    }

    for (const applicant of applicants) {
      const stillThere = await ctx.db.get(applicant._id);
      if (stillThere) await ctx.db.delete(applicant._id);
    }

    const profileAttachments = await ctx.db
      .query("attachments")
      .withIndex("by_profile", (q) => q.eq("profileId", args.id))
      .collect();
    for (const attachment of profileAttachments) {
      await ctx.db.delete(attachment._id);
    }

    await ctx.db.delete(args.id);
    return { ok: true };
  },
});

export const update = mutation({
  args: {
    id: v.id("profiles"),
    fullName: v.optional(v.string()),
    email: v.optional(v.string()),
    role: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { id, role, ...updates } = args;
    
    // Update profile fields
    if (Object.keys(updates).length > 0) {
      await ctx.db.patch(id, updates);
    }

    // Update role if provided
    if (role) {
      const profile = await ctx.db.get(id);
      if (!profile || !profile.userId) return;

      const userId = profile.userId;

      // Find the role ID
      const roleDoc = await ctx.db
        .query("roles")
        .withIndex("by_name", (q) => q.eq("name", role))
        .first();

      if (!roleDoc) {
        console.error(`Role ${role} not found`);
        return;
      }

      // Remove existing roles for this user
      const existingUserRoles = await ctx.db
        .query("userRoles")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect();

      for (const userRole of existingUserRoles) {
        await ctx.db.delete(userRole._id);
      }

      // Assign new role
      await ctx.db.insert("userRoles", {
        userId: profile.userId,
        roleId: roleDoc._id,
      });
    }
  },
});

// Internal mutation to create profile (called during registration)
export const create = mutation({
  args: {
    userId: v.id("users"),
    fullName: v.string(),
    documentType: v.string(),
    documentNumber: v.string(),
    phoneNumber: v.string(),
    address: v.optional(v.string()),
    birthDate: v.optional(v.string()),
    gender: v.optional(v.string()),
    role: v.optional(v.string()), // Role name to assign
  },
  handler: async (ctx, args) => {
    // Check if profile exists
    const existing = await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", args.userId))
      .first();
    if (existing) throw new Error("Profile already exists");

    await ctx.db.insert("profiles", {
      userId: args.userId,
      fullName: args.fullName,
      documentType: args.documentType,
      documentNumber: args.documentNumber,
      phoneNumber: args.phoneNumber,
      address: args.address,
      birthDate: args.birthDate,
      gender: args.gender,
    });

    if (args.role) {
      const role = await ctx.db
        .query("roles")
        .withIndex("by_name", (q) => q.eq("name", args.role!))
        .first();
      
      if (role) {
        await ctx.db.insert("userRoles", {
          userId: args.userId,
          roleId: role._id,
        });
      }
    }
  },
});

export const createCustomer = mutation({
  args: {
    fullName: v.string(),
    documentType: v.string(),
    documentNumber: v.string(),
    phoneNumber: v.string(),
    email: v.optional(v.string()),
    address: v.optional(v.string()),
    department: v.optional(v.string()),
    municipality: v.optional(v.string()),
    birthDate: v.optional(v.string()),
    gender: v.optional(v.string()),
    // El bot de WhatsApp reutiliza el perfil existente cuando el teléfono ya
    // está registrado. El dashboard NO debe hacerlo: ahí el usuario está
    // registrando a una persona nueva y necesita ver el conflicto.
    failIfPhoneExists: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const fullName = args.fullName.trim();
    const documentNumber = args.documentNumber.trim();
    const normalizedPhone = canonicalPhoneNumber(args.phoneNumber);
    const email = args.email?.trim() || undefined;

    if (!fullName) {
      throw new ConvexError("El nombre completo del cliente es obligatorio");
    }
    if (!documentNumber) {
      throw new ConvexError("El número de documento es obligatorio");
    }

    // Check if profile with same document number exists
    const existing = await ctx.db
      .query("profiles")
      .withIndex("by_documentNumber", (q) => q.eq("documentNumber", documentNumber))
      .first();

    if (existing) {
      throw new ConvexError(
        `Ya existe un cliente con el número de documento ${documentNumber} (${existing.fullName}).`
      );
    }

    let existingByPhone = null;
    for (const variant of phoneVariants(args.phoneNumber)) {
      const match = await ctx.db
        .query("profiles")
        .withIndex("by_phoneNumber", (q) => q.eq("phoneNumber", variant))
        .first();
      if (match) {
        existingByPhone = match;
        break;
      }
    }

    if (existingByPhone) {
      if (args.failIfPhoneExists) {
        throw new ConvexError(
          `Este teléfono ya está registrado a nombre de ${existingByPhone.fullName}. Use otro número o edite ese cliente.`
        );
      }
      return existingByPhone._id;
    }

    const id = await ctx.db.insert("profiles", {
      fullName,
      documentType: args.documentType,
      documentNumber,
      phoneNumber: normalizedPhone,
      email,
      address: args.address?.trim() || undefined,
      department: args.department?.trim() || undefined,
      municipality: args.municipality?.trim() || undefined,
      birthDate: args.birthDate,
      gender: args.gender,
    });

    return id;
  },
});

export const updateCustomer = mutation({
  args: {
    id: v.id("profiles"),
    fullName: v.optional(v.string()),
    documentType: v.optional(v.string()),
    documentNumber: v.optional(v.string()),
    phoneNumber: v.optional(v.string()),
    email: v.optional(v.string()),
    address: v.optional(v.string()),
    department: v.optional(v.string()),
    municipality: v.optional(v.string()),
    birthDate: v.optional(v.string()),
    gender: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { id, ...rawUpdates } = args;
    const current = await ctx.db.get(id);
    if (!current) throw new ConvexError("Cliente no encontrado");

    const updates = { ...rawUpdates };
    if (updates.fullName !== undefined) updates.fullName = updates.fullName.trim();
    if (updates.documentNumber !== undefined) updates.documentNumber = updates.documentNumber.trim();
    if (updates.email !== undefined) updates.email = updates.email.trim() || undefined;
    if (updates.address !== undefined) updates.address = updates.address.trim() || undefined;

    if (updates.documentNumber && updates.documentNumber !== current.documentNumber) {
      const duplicateDoc = await ctx.db
        .query("profiles")
        .withIndex("by_documentNumber", (q) => q.eq("documentNumber", updates.documentNumber!))
        .first();
      if (duplicateDoc && duplicateDoc._id !== id) {
        throw new ConvexError(
          `Ya existe otro cliente con el número de documento ${updates.documentNumber} (${duplicateDoc.fullName}).`
        );
      }
    }

    if (updates.phoneNumber !== undefined) {
      const normalizedPhone = canonicalPhoneNumber(updates.phoneNumber);
      for (const variant of phoneVariants(updates.phoneNumber)) {
        const duplicatePhone = await ctx.db
          .query("profiles")
          .withIndex("by_phoneNumber", (q) => q.eq("phoneNumber", variant))
          .first();
        if (duplicatePhone && duplicatePhone._id !== id) {
          throw new ConvexError(
            `Este teléfono ya está registrado a nombre de ${duplicatePhone.fullName}.`
          );
        }
      }
      updates.phoneNumber = normalizedPhone;
    }

    await ctx.db.patch(id, updates);
  },
});

export const addAttachment = mutation({
  args: {
    profileId: v.id("profiles"),
    fileName: v.string(),
    storageId: v.id("_storage"),
    mimeType: v.string(),
    size: v.number(),
  },
  handler: async (ctx, args) => {
    const url = await ctx.storage.getUrl(args.storageId);
    if (!url) throw new Error("Failed to get URL for storageId");

    const id = await ctx.db.insert("attachments", {
      profileId: args.profileId,
      fileName: args.fileName,
      storageId: args.storageId,
      url,
      mimeType: args.mimeType,
      size: args.size,
    });
    
    // Update profile documentStorageId as well to keep in sync if needed
    await ctx.db.patch(args.profileId, {
      documentStorageId: args.storageId,
    });

    return id;
  },
});

export const findByPhoneNumber = query({
  args: { phoneNumber: v.string() },
  handler: async (ctx, args) => {
    for (const variant of phoneVariants(args.phoneNumber)) {
      const profile = await ctx.db
        .query("profiles")
        .withIndex("by_phoneNumber", (q) => q.eq("phoneNumber", variant))
        .first();
      if (profile) return profile;
    }
    return null;
  },
});

export const findByDocumentNumber = query({
  args: { documentNumber: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("profiles")
      .withIndex("by_documentNumber", (q) => q.eq("documentNumber", args.documentNumber))
      .first();
  },
});

export const removeAttachment = mutation({
  args: {
    attachmentId: v.id("attachments"),
  },
  handler: async (ctx, args) => {
    const attachment = await ctx.db.get(args.attachmentId);
    if (!attachment) throw new Error("Attachment not found");
    
    if (attachment.storageId) {
      await ctx.storage.delete(attachment.storageId);
    }
    
    await ctx.db.delete(args.attachmentId);
    
    // If this was the profile document, clear it
    if (attachment.profileId) {
       const profile = await ctx.db.get(attachment.profileId);
       if (profile && profile.documentStorageId === attachment.storageId) {
         await ctx.db.patch(attachment.profileId, {
           documentStorageId: undefined,
         });
       }
    }
  },
});
