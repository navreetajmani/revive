import type { Access, CollectionConfig, FieldHook } from 'payload'

const appUserOnly: Access = ({ req }) => req.user?.collection === 'users'
const ownsMessage: Access = ({ req }) => {
  if (req.user?.collection !== 'users') return false
  return { owner: { equals: req.user.id } }
}
const setOwner: FieldHook = ({ req, operation, value }) => {
  if (operation === 'create' && req.user?.collection === 'users') return req.user.id
  return value
}
const setAuthorName: FieldHook = ({ req, operation, value }) => {
  if (operation === 'create' && req.user?.collection === 'users') return req.user.name || 'Revive member'
  return value
}

/** Group-chat messages inside a hobby circle. Signed-in app users can read and send. */
export const CircleMessages: CollectionConfig = {
  slug: 'circle-messages',
  labels: { singular: 'Circle message', plural: 'Circle messages' },
  admin: {
    group: 'Revive',
    useAsTitle: 'body',
    defaultColumns: ['circle', 'authorName', 'body', 'createdAt'],
  },
  access: {
    create: appUserOnly,
    read: appUserOnly,
    update: ownsMessage,
    delete: ownsMessage,
    admin: ({ req }) => req.user?.collection === 'admins',
  },
  fields: [
    { name: 'circle', type: 'text', required: true, index: true, maxLength: 80 },
    { name: 'body', type: 'textarea', required: true, maxLength: 500 },
    {
      name: 'owner',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
      access: { create: () => false, update: () => false },
      hooks: { beforeChange: [setOwner] },
    },
    {
      name: 'authorName',
      type: 'text',
      access: { create: () => false, update: () => false },
      hooks: { beforeChange: [setAuthorName] },
    },
  ],
  versions: false,
}
